import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useMatchStore } from "../../src/store/matchStore";

type NotificationTab = "all" | "matches" | "system";

export default function NotificationsScreen() {
  const notifications = useMatchStore((state) => state.notifications);
  const markNotificationRead = useMatchStore(
    (state) => state.markNotificationRead
  );

  const [activeTab, setActiveTab] = useState<NotificationTab>("all");

  const counts = useMemo(
    () => ({
      all: notifications.length,
      matches: notifications.filter((n) => n.category === "matches").length,
      system: notifications.filter((n) => n.category === "system").length,
    }),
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

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {visibleItems.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => markNotificationRead(item.id)}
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
        ))}
      </ScrollView>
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
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
    gap: 10,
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