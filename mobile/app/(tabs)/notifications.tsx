import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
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
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import {
  type NotificationItem,
  useMatchStore,
} from "../../src/store/matchStore";

type NotificationTab = "all" | "matches" | "system";

export default function NotificationsScreen() {
  const notifications = useMatchStore((state) => state.notifications);
  const loadingNotifications = useMatchStore(
    (state) => state.loadingNotifications
  );
  const error = useMatchStore((state) => state.error);
  const fetchNotifications = useMatchStore((state) => state.fetchNotifications);
  const markNotificationRead = useMatchStore(
    (state) => state.markNotificationRead
  );
  const markAllNotificationsRead = useMatchStore(
    (state) => state.markAllNotificationsRead
  );

  const [activeTab, setActiveTab] = useState<NotificationTab>("all");
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void fetchNotifications();
    }, [fetchNotifications])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchNotifications();
    } finally {
      setRefreshing(false);
    }
  }, [fetchNotifications]);

  const counts = useMemo(
    () => ({
      all: notifications.length,
      matches: notifications.filter((n) => n.category === "matches").length,
      system: notifications.filter((n) => n.category === "system").length,
    }),
    [notifications]
  );

  const hasUnread = useMemo(
    () => notifications.some((n) => n.isUnread),
    [notifications]
  );

  const visibleItems = useMemo(() => {
    if (activeTab === "all") return notifications;
    return notifications.filter((n) => n.category === activeTab);
  }, [notifications, activeTab]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/home");
    }
  };

  const handleItemPress = (item: NotificationItem) => {
    if (item.isUnread) {
      markNotificationRead(item.id);
    }

    switch (item.targetScreen) {
      case "Requests":
        router.push("/(tabs)/requests");
        break;
      case "Chat":
        if (item.targetId) {
          router.push({
            pathname: "/chat/[conversationId]",
            params: { conversationId: item.targetId },
          });
        } else {
          router.push("/(tabs)/chat");
        }
        break;
      case "Upgrade Plan":
        router.push("/plans");
        break;
      case "Verification":
        router.push("/profile/id-verification");
        break;
      case "Profile":
        router.push("/(tabs)/profile");
        break;
      default:
        break;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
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
        <Text style={styles.title}>Notifications</Text>
        {hasUnread ? (
          <Pressable
            onPress={() => {
              void markAllNotificationsRead();
            }}
            hitSlop={8}
            accessibilityRole="button"
            style={styles.markAllBtn}
          >
            <Text style={styles.markAllText}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.tabsRow}>
        {(
          [
            { key: "all", label: `All (${counts.all})` },
            { key: "matches", label: `Matches (${counts.matches})` },
            { key: "system", label: `System (${counts.system})` },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.pill, selected && styles.pillActive]}
            >
              <Text
                style={[styles.pillText, selected && styles.pillTextActive]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => {
              void handleRefresh();
            }}
            hitSlop={8}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {loadingNotifications && notifications.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={
            visibleItems.length === 0 ? styles.emptyContainer : styles.listContent
          }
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
          {visibleItems.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="notifications-outline"
                size={34}
                color={COLORS.placeholder}
              />
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptySub}>
                New requests, acceptances, and account updates will appear here.
              </Text>
            </View>
          ) : (
            visibleItems.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => handleItemPress(item)}
                style={({ pressed }) => [
                  styles.card,
                  item.isUnread ? styles.cardUnread : styles.cardRead,
                  pressed && styles.pressed,
                ]}
              >
                {item.isSystemBadge ? (
                  <View style={styles.systemCircle}>
                    <Ionicons
                      name="star-outline"
                      size={20}
                      color={COLORS.goldIcon}
                    />
                  </View>
                ) : item.photoUrl ? (
                  <Image source={{ uri: item.photoUrl }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Ionicons name="person" size={20} color={COLORS.primary} />
                  </View>
                )}

                <View style={styles.cardBody}>
                  <View style={styles.cardTopRow}>
                    <Text numberOfLines={1} style={styles.cardTitle}>
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.timeText,
                        item.timeLabel === "Just Now" && styles.timeHighlight,
                      ]}
                    >
                      {item.timeLabel}
                    </Text>
                  </View>

                  <Text style={styles.bodyText}>{item.body}</Text>
                </View>
              </Pressable>
            ))
          )}
        </ScrollView>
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
    flex: 1,
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  markAllBtn: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
  },
  tabsRow: {
    flexDirection: "row",
    paddingHorizontal: SPACING.md,
    gap: 8,
    marginBottom: SPACING.md,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  pillActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  pillTextActive: {
    color: "#FFFFFF",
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
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
    gap: 10,
  },
  emptyContainer: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 12,
    gap: 12,
  },
  cardUnread: {
    backgroundColor: COLORS.noticeBg,
    borderColor: COLORS.noticeBorder,
  },
  cardRead: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.pillBg,
    alignItems: "center",
    justifyContent: "center",
  },
  systemCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.goldBg,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
    gap: 3,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  timeText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  timeHighlight: {
    color: COLORS.accent,
    fontWeight: "600",
  },
  bodyText: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});