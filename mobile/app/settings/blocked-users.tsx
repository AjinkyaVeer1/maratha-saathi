import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { matchService } from "../../src/services/match.service";

interface BlockedMember {
  id: string;
  name: string;
  city: string | null;
  reason: string | null;
  createdAt: string | null;
}

function normalizeBlocked(raw: Record<string, unknown>): BlockedMember {
  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? "Member").trim() || "Member",
    city:
      typeof raw.city === "string" && raw.city.trim() ? raw.city.trim() : null,
    reason:
      typeof raw.reason === "string" && raw.reason.trim()
        ? raw.reason.trim()
        : null,
    createdAt: typeof raw.created_at === "string" ? raw.created_at : null,
  };
}

function formatBlockedDate(raw: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)
    ? `${trimmed.replace(" ", "T")}Z`
    : trimmed;
  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) return "";
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function BlockedUsersScreen() {
  const [items, setItems] = useState<BlockedMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBlocked = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await matchService.getBlocked();
      setItems(res.blocked.map(normalizeBlocked).filter((u) => u.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load blocked users."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadBlocked(false);
    }, [loadBlocked])
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  };

  const performUnblock = async (member: BlockedMember) => {
    if (unblockingId) return;
    setUnblockingId(member.id);
    setError(null);

    try {
      await matchService.unblockUser(member.id);
      setItems((prev) => prev.filter((item) => item.id !== member.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not unblock this member."
      );
    } finally {
      setUnblockingId(null);
    }
  };

  const confirmUnblock = (member: BlockedMember) => {
    if (unblockingId) return;

    if (Platform.OS === "web") {
      const confirmFn = (globalThis as { confirm?: (msg: string) => boolean })
        .confirm;
      if (!confirmFn || confirmFn(`Unblock ${member.name}?`)) {
        void performUnblock(member);
      }
      return;
    }

    Alert.alert(
      "Unblock Member",
      `Are you sure you want to unblock ${member.name}? Their profile may appear in matches again.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unblock",
          onPress: () => {
            void performUnblock(member);
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: BlockedMember }) => {
    const busy = unblockingId === item.id;
    const dateLabel = formatBlockedDate(item.createdAt);

    return (
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
        </View>

        <View style={styles.cardBody}>
          <Text numberOfLines={1} style={styles.name}>
            {item.name}
          </Text>
          {item.city || dateLabel ? (
            <Text numberOfLines={1} style={styles.meta}>
              {[item.city, dateLabel ? `Blocked ${dateLabel}` : null]
                .filter(Boolean)
                .join(" • ")}
            </Text>
          ) : null}
          {item.reason ? (
            <Text numberOfLines={2} style={styles.reason}>
              Reason: {item.reason}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => confirmUnblock(item)}
          disabled={unblockingId !== null}
          accessibilityRole="button"
          accessibilityLabel={`Unblock ${item.name}`}
          style={({ pressed }) => [
            styles.unblockBtn,
            unblockingId !== null && !busy && styles.btnDisabled,
            !busy && pressed && styles.pressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color={COLORS.accent} />
          ) : (
            <Text style={styles.unblockText}>Unblock</Text>
          )}
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Blocked Users</Text>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText} accessibilityRole="alert">
            {error}
          </Text>
          <Pressable
            onPress={() => {
              void loadBlocked(false);
            }}
            hitSlop={8}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {loading && items.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={
            items.length === 0 ? styles.emptyContainer : styles.list
          }
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void loadBlocked(true);
              }}
              tintColor={COLORS.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name="shield-checkmark-outline"
                size={38}
                color={COLORS.placeholder}
              />
              <Text style={styles.emptyTitle}>No blocked users</Text>
              <Text style={styles.emptySub}>
                Members you block will appear here. Blocked members cannot view
                your profile, send requests, or see your shared contact details.
              </Text>
            </View>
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
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    gap: 8,
  },
  backBtn: {
    width: 30,
    height: 30,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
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
    borderWidth: 1,
    borderColor: COLORS.noticeBorder,
    borderRadius: RADIUS.sm,
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
  },
  retryText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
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
    padding: 14,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.accent,
  },
  cardBody: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  reason: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  unblockBtn: {
    minWidth: 76,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  unblockText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.accent,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.85,
  },
});