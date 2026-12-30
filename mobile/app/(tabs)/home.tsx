import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { MatchCard } from "../../src/components/cards/MatchCard";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { AiMatchFab } from "../../src/components/ai/AiMatchFab";
import { useAuthStore } from "../../src/store/authStore";
import {
  type AppliedFilters,
  filterProfiles,
  formatHeightDots,
  useMatchStore,
} from "../../src/store/matchStore";
import { useOnboardingStore } from "../../src/store/onboardingStore";
import { getOppositeGender } from "../../src/utils/matching";

const ITEMS_PER_PAGE = 5;

interface ActiveChip {
  key: keyof AppliedFilters;
  label: string;
}

function buildActiveChips(filters: AppliedFilters | null): ActiveChip[] {
  if (!filters) return [];
  const chips: ActiveChip[] = [];

  if (filters.ageRange) {
    chips.push({
      key: "ageRange",
      label: `Age: ${filters.ageRange[0]}–${filters.ageRange[1]}`,
    });
  }
  if (filters.heightRange) {
    chips.push({
      key: "heightRange",
      label: `Height: ${formatHeightDots(filters.heightRange[0])}–${formatHeightDots(filters.heightRange[1])}`,
    });
  }
  if (filters.diet) chips.push({ key: "diet", label: filters.diet });
  if (filters.maritalStatus) {
    chips.push({ key: "maritalStatus", label: filters.maritalStatus });
  }
  if (filters.subCaste) chips.push({ key: "subCaste", label: filters.subCaste });
  if (filters.manglik) {
    chips.push({ key: "manglik", label: `Manglik: ${filters.manglik}` });
  }
  if (filters.country) chips.push({ key: "country", label: filters.country });
  if (filters.state) chips.push({ key: "state", label: filters.state });
  if (filters.city) chips.push({ key: "city", label: filters.city });
  if (filters.education) {
    chips.push({ key: "education", label: filters.education });
  }
  if (filters.earning) chips.push({ key: "earning", label: filters.earning });

  return chips;
}

export default function HomeScreen() {
  const authUser = useAuthStore((state) => state.user);
  const fullName = useOnboardingStore((state) => state.basicInfo.fullName);
  const onboardingGender = useOnboardingStore(
    (state) => state.basicInfo.gender
  );
  const { gender: profileGender } = useProfile();

  const effectiveGender = onboardingGender || profileGender;
  const targetMatchGender = getOppositeGender(effectiveGender);

  const profiles = useMatchStore((state) => state.profiles);
  const savedIds = useMatchStore((state) => state.savedIds);
  const appliedFilters = useMatchStore((state) => state.appliedFilters);
  const preferencesSet = useMatchStore((state) => state.preferencesSet);
  const isPaidMember = useMatchStore((state) => state.isPaidMember);
  const notifications = useMatchStore((state) => state.notifications);
  const loadingProfiles = useMatchStore((state) => state.loadingProfiles);
  const error = useMatchStore((state) => state.error);

  const fetchProfiles = useMatchStore((state) => state.fetchProfiles);
  const fetchSaved = useMatchStore((state) => state.fetchSaved);
  const fetchNotifications = useMatchStore((state) => state.fetchNotifications);
  const toggleSaved = useMatchStore((state) => state.toggleSaved);
  const setAppliedFilters = useMatchStore((state) => state.setAppliedFilters);
  const clearFilterKey = useMatchStore((state) => state.clearFilterKey);

  const [currentPage, setCurrentPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);

  const effectiveFullName = fullName.trim() || authUser?.name?.trim() || "";
  const firstName = effectiveFullName.split(/\s+/)[0] || "Member";
  const effectiveIsPaid = authUser
    ? authUser.plan === "Silver" || authUser.plan === "Gold"
    : isPaidMember;

  const hasUnread = notifications.some((n) => n.isUnread);
  const chips = useMemo(() => buildActiveChips(appliedFilters), [appliedFilters]);
  const isFiltered = chips.length > 0;

  useFocusEffect(
    useCallback(() => {
      void fetchProfiles(appliedFilters);
      void fetchSaved();
      void fetchNotifications();
    }, [fetchProfiles, fetchSaved, fetchNotifications, appliedFilters])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        fetchProfiles(appliedFilters),
        fetchSaved(),
        fetchNotifications(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [fetchProfiles, fetchSaved, fetchNotifications, appliedFilters]);

  const filteredProfiles = useMemo(
    () => filterProfiles(profiles, appliedFilters, effectiveGender),
    [profiles, appliedFilters, effectiveGender]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProfiles.length / ITEMS_PER_PAGE)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [appliedFilters, targetMatchGender]);

  const pageProfiles = useMemo(() => {
    const start = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredProfiles.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProfiles, safeCurrentPage]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    for (let i = 1; i <= totalPages; i += 1) {
      pages.push(i);
    }
    return pages;
  }, [totalPages]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            tintColor={COLORS.accent}
          />
        }
      >
        {/* Top Greeting & Actions */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Hello {firstName},</Text>
            <Text style={styles.heading}>Discover</Text>
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => router.push("/filters")}
              accessibilityRole="button"
              accessibilityLabel="Open filters"
              style={({ pressed }) => [
                styles.iconSquareBtn,
                isFiltered && styles.iconSquareBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="options-outline"
                size={20}
                color={isFiltered ? "#FFFFFF" : COLORS.textPrimary}
              />
            </Pressable>

            <Pressable
              onPress={() => router.push("/(tabs)/notifications")}
              accessibilityRole="button"
              accessibilityLabel="Open notifications"
              style={({ pressed }) => [
                styles.iconSquareBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="notifications-outline"
                size={20}
                color={COLORS.textPrimary}
              />
              {hasUnread ? <View style={styles.unreadDot} /> : null}
            </Pressable>
          </View>
        </View>

        {/* Error banner */}
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              onPress={() => {
                void handleRefresh();
              }}
              hitSlop={8}
            >
              <Text style={styles.clearBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {/* 11. Home: Set Partner Preferences banner (hidden once saved or filtered) */}
        {!preferencesSet && !isFiltered ? (
          <Pressable
            onPress={() => router.push("/preferences")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.prefBanner,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.prefIconBox}>
              <Ionicons name="heart-outline" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.prefText}>Set Partner Preferences</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.accent} />
          </Pressable>
        ) : null}

        {/* 11.3 After Filter: Active chips + Clear + match count */}
        {isFiltered && targetMatchGender ? (
          <View style={styles.filterSummaryWrap}>
            <View style={styles.chipsRowWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsScroll}
              >
                {chips.map((chip) => (
                  <Pressable
                    key={chip.key}
                    onPress={() => clearFilterKey(chip.key)}
                    style={styles.activeChip}
                  >
                    <Text style={styles.activeChipText}>{chip.label}</Text>
                    <Ionicons
                      name="close"
                      size={13}
                      color={COLORS.pillText}
                    />
                  </Pressable>
                ))}
              </ScrollView>

              <Pressable
                onPress={() => setAppliedFilters(null)}
                hitSlop={8}
                style={styles.clearBtn}
              >
                <Text style={styles.clearBtnText}>Clear</Text>
              </Pressable>
            </View>

            <Text style={styles.matchCount}>
              {filteredProfiles.length}{" "}
              {filteredProfiles.length === 1 ? "profile matches" : "profiles match"}{" "}
              your filters
            </Text>
          </View>
        ) : null}

        {/* Match cards feed */}
        {!targetMatchGender ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="person-outline"
              size={34}
              color={COLORS.accent}
            />
            <Text style={styles.emptyTitle}>Set your gender to see matches</Text>
            <Text style={styles.emptySubtitle}>
              Complete your basic details so we can show compatible profiles.
            </Text>
            <Pressable
              onPress={() => router.push("/(onboarding)/basic-info")}
              style={styles.emptyBtn}
            >
              <Text style={styles.emptyBtnText}>Complete Basic Info</Text>
            </Pressable>
          </View>
        ) : loadingProfiles && profiles.length === 0 ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator size="large" color={COLORS.accent} />
            <Text style={styles.emptySubtitle}>Loading matches...</Text>
          </View>
        ) : pageProfiles.length > 0 ? (
          <View style={styles.cardsList}>
            {pageProfiles.map((profile) => (
              <MatchCard
                key={profile.id}
                profile={profile}
                isSaved={savedIds.includes(profile.id)}
                isPaidMember={effectiveIsPaid}
                onToggleSave={toggleSaved}
                onUpgradePress={() => router.push("/plans")}
                onCardPress={(item) =>
                  router.push({
                    pathname: "/view-profile",
                    params: { profileId: item.id },
                  })
                }
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons
              name="search-outline"
              size={34}
              color={COLORS.accent}
            />
            <Text style={styles.emptyTitle}>No profiles match</Text>
            <Text style={styles.emptySubtitle}>
              {isFiltered
                ? "Try widening your age, height, or location filters."
                : "No compatible profiles are available right now."}
            </Text>
            <Pressable
              onPress={() => {
                if (isFiltered) {
                  setAppliedFilters(null);
                } else {
                  void handleRefresh();
                }
              }}
              style={styles.emptyBtn}
            >
              <Text style={styles.emptyBtnText}>
                {isFiltered ? "Clear Filters" : "Refresh"}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Pagination bar */}
        {filteredProfiles.length > 0 ? (
          <View style={styles.paginationRow}>
            <Pressable
              disabled={safeCurrentPage === 1}
              onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
              hitSlop={8}
              style={styles.pageArrow}
            >
              <Ionicons
                name="chevron-back"
                size={16}
                color={
                  safeCurrentPage === 1 ? COLORS.placeholder : COLORS.textPrimary
                }
              />
            </Pressable>

            {pageNumbers.map((num) => {
              const active = num === safeCurrentPage;
              return (
                <Pressable
                  key={num}
                  onPress={() => setCurrentPage(num)}
                  style={[styles.pageNumBtn, active && styles.pageNumBtnActive]}
                >
                  <Text
                    style={[
                      styles.pageNumText,
                      active && styles.pageNumTextActive,
                    ]}
                  >
                    {num}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              disabled={safeCurrentPage === totalPages}
              onPress={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
              hitSlop={8}
              style={styles.pageArrow}
            >
              <Ionicons
                name="chevron-forward"
                size={16}
                color={
                  safeCurrentPage === totalPages
                    ? COLORS.placeholder
                    : COLORS.textPrimary
                }
              />
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      <AiMatchFab />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 84,
    gap: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  greeting: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 1,
  },
  heading: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconSquareBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  iconSquareBtnActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  unreadDot: {
    position: "absolute",
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.noticeBg,
    borderWidth: 1,
    borderColor: COLORS.noticeBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
  },
  prefBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.noticeBg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 12,
  },
  prefIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  prefText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  filterSummaryWrap: {
    gap: 8,
  },
  chipsRowWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  chipsScroll: {
    gap: 8,
    paddingRight: 4,
  },
  activeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  activeChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.pillText,
  },
  clearBtn: {
    paddingVertical: 4,
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.accent,
  },
  matchCount: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  cardsList: {
    gap: 14,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 40,
    paddingHorizontal: SPACING.lg,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  emptyBtn: {
    marginTop: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
  },
  emptyBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  paginationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 4,
  },
  pageArrow: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  pageNumBtn: {
    minWidth: 30,
    height: 30,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  pageNumBtnActive: {
    backgroundColor: COLORS.accent,
  },
  pageNumText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  pageNumTextActive: {
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.8,
  },
});