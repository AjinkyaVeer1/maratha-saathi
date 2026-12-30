import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { getProtectedMediaSource } from "../../src/services/api";
import { matchService } from "../../src/services/match.service";
import { useAuthStore } from "../../src/store/authStore";

const PAGE_LIMIT = 15;
const FALLBACK_CITIES = ["Pune", "Mumbai", "Kolhapur", "Nashik", "Nagpur"];

interface SearchProfile {
  id: string;
  name: string;
  age: number | null;
  city: string | null;
  subCaste: string | null;
  education: string | null;
  profession: string | null;
  plan: string;
  verified: boolean;
  photoIds: string[];
}

function normalizeMatch(raw: Record<string, unknown>): SearchProfile {
  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? "Member").trim() || "Member",
    age: typeof raw.age === "number" ? raw.age : null,
    city: typeof raw.city === "string" && raw.city.trim() ? raw.city : null,
    subCaste:
      typeof raw.sub_caste === "string" && raw.sub_caste.trim()
        ? raw.sub_caste
        : null,
    education:
      typeof raw.education === "string" && raw.education.trim()
        ? raw.education
        : null,
    profession:
      typeof raw.profession === "string" && raw.profession.trim()
        ? raw.profession
        : null,
    plan: typeof raw.plan === "string" ? raw.plan : "Free",
    verified: raw.verification_status === "Verified",
    photoIds: Array.isArray(raw.photoIds)
      ? raw.photoIds.map((id) => String(id)).filter(Boolean)
      : [],
  };
}

export default function SearchScreen() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const { masterData } = useProfile();

  const isPaidMember = user?.plan === "Silver" || user?.plan === "Gold";

  const cityOptions = useMemo(() => {
    const serverCities = masterData.city?.map((c) => c.value).filter(Boolean);
    return serverCities && serverCities.length > 0
      ? serverCities.slice(0, 8)
      : FALLBACK_CITIES;
  }, [masterData.city]);

  const [queryInput, setQueryInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [results, setResults] = useState<SearchProfile[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reqCounterRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(queryInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [queryInput]);

  const loadSavedIds = useCallback(async () => {
    try {
      const res = await matchService.getSaved();
      setSavedIds(
        res.matches.map((m) => String(m.id ?? "")).filter(Boolean)
      );
    } catch {
      // Keep previous saved state on transient failure
    }
  }, []);

  const fetchMatches = useCallback(
    async (nextPage: number, mode: "replace" | "append" | "refresh") => {
      const currentReq = reqCounterRef.current + 1;
      reqCounterRef.current = currentReq;

      if (mode === "refresh") setRefreshing(true);
      else if (mode === "append") setLoadingMore(true);
      else setLoading(true);

      setError(null);
      try {
        const res = await matchService.getMatches({
          search: debouncedQuery || undefined,
          city: selectedCity || undefined,
          verified: verifiedOnly || undefined,
          page: nextPage,
          limit: PAGE_LIMIT,
        });

        if (reqCounterRef.current !== currentReq) return;

        const mapped = res.matches
          .map(normalizeMatch)
          .filter((item) => item.id);

        setResults((prev) =>
          mode === "append"
            ? [
                ...prev,
                ...mapped.filter((m) => !prev.some((p) => p.id === m.id)),
              ]
            : mapped
        );
        setPage(res.pagination.page);
        setTotal(res.pagination.total);
      } catch (err) {
        if (reqCounterRef.current !== currentReq) return;
        setError(
          err instanceof Error ? err.message : "Could not load search results."
        );
      } finally {
        if (reqCounterRef.current === currentReq) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [debouncedQuery, selectedCity, verifiedOnly]
  );

  useEffect(() => {
    void fetchMatches(1, "replace");
  }, [fetchMatches]);

  useFocusEffect(
    useCallback(() => {
      void loadSavedIds();
    }, [loadSavedIds])
  );

  const handleToggleSave = async (targetId: string) => {
    const currentlySaved = savedIds.includes(targetId);
    setSavedIds((prev) =>
      currentlySaved ? prev.filter((id) => id !== targetId) : [...prev, targetId]
    );

    try {
      if (currentlySaved) {
        await matchService.unsaveProfile(targetId);
      } else {
        await matchService.saveProfile(targetId);
      }
    } catch (err) {
      setSavedIds((prev) =>
        currentlySaved ? [...prev, targetId] : prev.filter((id) => id !== targetId)
      );
      setError(
        err instanceof Error ? err.message : "Could not update saved profile."
      );
    }
  };

  const hasFilters = Boolean(debouncedQuery || selectedCity || verifiedOnly);
  const canLoadMore = results.length < total;

  const renderItem = ({ item }: { item: SearchProfile }) => {
    const saved = savedIds.includes(item.id);
    const primaryPhotoId = item.photoIds[0] ?? null;

    return (
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/view-profile",
            params: { profileId: item.id },
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`View ${item.name}`}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.thumbWrap}>
          {primaryPhotoId ? (
            <Image
              source={getProtectedMediaSource(primaryPhotoId, token)}
              style={styles.thumb}
              blurRadius={isPaidMember ? 0 : 12}
            />
          ) : (
            <Ionicons name="person-outline" size={26} color={COLORS.placeholder} />
          )}
        </View>

        <View style={styles.cardBody}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={styles.name}>
              {item.name}
              {item.age ? `, ${item.age}` : ""}
            </Text>
            {item.verified ? (
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={COLORS.accent}
              />
            ) : null}
          </View>

          <Text numberOfLines={1} style={styles.meta}>
            {[item.city, item.subCaste].filter(Boolean).join(" • ") ||
              "Location not added"}
          </Text>

          <Text numberOfLines={1} style={styles.meta}>
            {[item.education, item.profession].filter(Boolean).join(" • ") ||
              "Career details pending"}
          </Text>

          {!isPaidMember && primaryPhotoId ? (
            <Pressable
              onPress={() => router.push("/plans")}
              hitSlop={4}
              style={styles.unlockPill}
            >
              <Text style={styles.unlockText}>Upgrade to view photo</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => {
            void handleToggleSave(item.id);
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Remove saved profile" : "Save profile"}
          style={styles.saveIconBtn}
        >
          <Ionicons
            name={saved ? "bookmark" : "bookmark-outline"}
            size={20}
            color={saved ? COLORS.accent : COLORS.textSecondary}
          />
        </Pressable>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={COLORS.placeholder} />
          <TextInput
            value={queryInput}
            onChangeText={setQueryInput}
            placeholder="Search by name, city, or profession"
            placeholderTextColor={COLORS.placeholder}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {queryInput ? (
            <Pressable
              onPress={() => setQueryInput("")}
              hitSlop={8}
              accessibilityLabel="Clear search"
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={COLORS.placeholder}
              />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Pressable
            onPress={() => setVerifiedOnly((v) => !v)}
            style={[styles.chip, verifiedOnly && styles.chipActive]}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={14}
              color={verifiedOnly ? "#FFFFFF" : COLORS.pillText}
            />
            <Text
              style={[styles.chipText, verifiedOnly && styles.chipTextActive]}
            >
              Verified Only
            </Text>
          </Pressable>

          {cityOptions.map((city) => {
            const active = selectedCity === city;
            return (
              <Pressable
                key={city}
                onPress={() => setSelectedCity(active ? "" : city)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {city}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.metaRow}>
          <Text style={styles.countText}>
            {total} {total === 1 ? "profile" : "profiles"} found
          </Text>
          {hasFilters ? (
            <Pressable
              onPress={() => {
                setQueryInput("");
                setDebouncedQuery("");
                setSelectedCity("");
                setVerifiedOnly(false);
              }}
              hitSlop={8}
            >
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => {
              void fetchMatches(1, "replace");
            }}
            hitSlop={8}
          >
            <Text style={styles.clearText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {loading && results.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={
            results.length === 0 ? styles.emptyContainer : styles.list
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void Promise.all([
                  fetchMatches(1, "refresh"),
                  loadSavedIds(),
                ]);
              }}
              tintColor={COLORS.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name="search-outline"
                size={38}
                color={COLORS.placeholder}
              />
              <Text style={styles.emptyTitle}>No matching profiles</Text>
              <Text style={styles.emptySub}>
                Try another keyword, city, or turn off the Verified filter.
              </Text>
            </View>
          }
          ListFooterComponent={
            canLoadMore ? (
              <Pressable
                onPress={() => {
                  void fetchMatches(page + 1, "append");
                }}
                disabled={loadingMore}
                style={({ pressed }) => [
                  styles.loadMoreBtn,
                  pressed && styles.pressed,
                ]}
              >
                {loadingMore ? (
                  <ActivityIndicator size="small" color={COLORS.accent} />
                ) : (
                  <Text style={styles.loadMoreText}>Load more</Text>
                )}
              </Pressable>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    gap: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  chipsRow: {
    gap: 8,
    paddingRight: 4,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.pillBg,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: COLORS.accent,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.pillText,
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  countText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  clearText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.noticeBg,
    borderRadius: RADIUS.sm,
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
    gap: 12,
  },
  emptyContainer: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 12,
  },
  thumbWrap: {
    width: 68,
    height: 82,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  cardBody: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  name: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  unlockPill: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.noticeBg,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 4,
  },
  unlockText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.accent,
  },
  saveIconBtn: {
    padding: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  loadMoreBtn: {
    height: 44,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  loadMoreText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.accent,
  },
  pressed: {
    opacity: 0.85,
  },
});