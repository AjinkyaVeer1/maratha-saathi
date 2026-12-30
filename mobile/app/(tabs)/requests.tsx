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
  type ConnectionRequest,
  type RequestStatus,
  useMatchStore,
} from "../../src/store/matchStore";

export default function RequestsScreen() {
  const requests = useMatchStore((state) => state.requests);
  const loadingRequests = useMatchStore((state) => state.loadingRequests);
  const error = useMatchStore((state) => state.error);
  const fetchRequests = useMatchStore((state) => state.fetchRequests);
  const acceptRequest = useMatchStore((state) => state.acceptRequest);
  const declineRequest = useMatchStore((state) => state.declineRequest);
  const cancelRequest = useMatchStore((state) => state.cancelRequest);
  const acceptAgainRequest = useMatchStore((state) => state.acceptAgainRequest);

  const [activeTab, setActiveTab] = useState<RequestStatus>("accepted");
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void fetchRequests();
    }, [fetchRequests])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchRequests();
    } finally {
      setRefreshing(false);
    }
  }, [fetchRequests]);

  const counts = useMemo(
    () => ({
      accepted: requests.filter((r) => r.status === "accepted").length,
      received: requests.filter((r) => r.status === "received").length,
      sent: requests.filter((r) => r.status === "sent").length,
      declined: requests.filter((r) => r.status === "declined").length,
    }),
    [requests]
  );

  const visibleRequests = useMemo(
    () => requests.filter((r) => r.status === activeTab),
    [requests, activeTab]
  );

  const handleOpenProfile = (item: ConnectionRequest) => {
    router.push({
      pathname: "/view-profile",
      params: {
        profileId: item.profileId,
        requestId: item.id,
        from: "requests",
      },
    });
  };

  const handleOpenAccepted = (item: ConnectionRequest) => {
    if (item.conversationId) {
      router.push({
        pathname: "/chat/[conversationId]",
        params: { conversationId: item.conversationId },
      });
      return;
    }
    handleOpenProfile(item);
  };

  const renderAvatar = (item: ConnectionRequest) =>
    item.photoUrl ? (
      <Image source={{ uri: item.photoUrl }} style={styles.avatar} />
    ) : (
      <View style={styles.avatarFallback}>
        <Ionicons name="person" size={20} color={COLORS.primary} />
      </View>
    );

  const renderMetaRow = (item: ConnectionRequest) => {
    if (!item.heightLabel && !item.city && !item.education) return null;

    return (
      <View style={styles.metaRow}>
        {item.heightLabel ? (
          <View style={styles.metaItem}>
            <Ionicons
              name="resize-outline"
              size={11}
              color={COLORS.textSecondary}
            />
            <Text style={styles.metaText}>{item.heightLabel}</Text>
          </View>
        ) : null}

        {item.city ? (
          <View style={styles.metaItem}>
            <Ionicons
              name="location-outline"
              size={11}
              color={COLORS.textSecondary}
            />
            <Text numberOfLines={1} style={styles.metaText}>
              {item.city}
            </Text>
          </View>
        ) : null}

        {item.education ? (
          <View style={[styles.metaItem, styles.metaItemFlex]}>
            <Ionicons
              name="school-outline"
              size={11}
              color={COLORS.textSecondary}
            />
            <Text numberOfLines={1} style={styles.metaText}>
              {item.education}
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Requests</Text>
      </View>

      <View style={styles.tabsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {(
            [
              { key: "accepted", label: `Accepted (${counts.accepted})` },
              { key: "received", label: `Received (${counts.received})` },
              { key: "sent", label: `Sent (${counts.sent})` },
              { key: "declined", label: `Declined (${counts.declined})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text
                  style={[styles.pillText, active && styles.pillTextActive]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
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

      {loadingRequests && requests.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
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
          {visibleRequests.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons
                name="people-outline"
                size={30}
                color={COLORS.placeholder}
              />
              <Text style={styles.emptyText}>No {activeTab} requests yet.</Text>
            </View>
          ) : null}

          {visibleRequests.map((item) => {
            if (activeTab === "accepted") {
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleOpenAccepted(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.name}'s contact details`}
                  style={({ pressed }) => [
                    styles.acceptedCard,
                    pressed && styles.pressed,
                  ]}
                >
                  {renderAvatar(item)}
                  <View style={styles.acceptedBody}>
                    <Text numberOfLines={1} style={styles.cardName}>
                      {item.name}
                    </Text>
                    <Text numberOfLines={1} style={styles.previewText}>
                      {item.previewMessage}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.textSecondary}
                  />
                </Pressable>
              );
            }

            return (
              <View key={item.id} style={styles.actionCard}>
                <Pressable
                  onPress={() => handleOpenProfile(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.name}'s profile`}
                  style={({ pressed }) => [
                    styles.actionTopRow,
                    pressed && styles.pressed,
                  ]}
                >
                  {renderAvatar(item)}
                  <View style={styles.actionInfo}>
                    <Text numberOfLines={1} style={styles.cardName}>
                      {item.name}
                      {item.age > 0 ? `, ${item.age}` : ""}
                    </Text>
                    {renderMetaRow(item)}
                  </View>
                </Pressable>

                {activeTab === "received" ? (
                  <View style={styles.dualButtons}>
                    <Pressable
                      onPress={() => declineRequest(item.id)}
                      style={({ pressed }) => [
                        styles.outlineBtn,
                        styles.halfBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.outlineBtnText}>Decline</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => acceptRequest(item.id)}
                      style={({ pressed }) => [
                        styles.solidBtn,
                        styles.halfBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.solidBtnText}>Accept</Text>
                    </Pressable>
                  </View>
                ) : null}

                {activeTab === "sent" ? (
                  <Pressable
                    onPress={() => cancelRequest(item.id)}
                    style={({ pressed }) => [
                      styles.outlineBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.outlineBtnText}>Cancel Request</Text>
                  </Pressable>
                ) : null}

                {activeTab === "declined" ? (
                  <Pressable
                    onPress={() => acceptAgainRequest(item.id)}
                    style={({ pressed }) => [
                      styles.outlineBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.outlineBtnText}>Accept Again</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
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
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  tabsContainer: {
    marginBottom: SPACING.md,
  },
  tabsContent: {
    paddingHorizontal: SPACING.md,
    gap: 8,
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
  acceptedCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 12,
  },
  acceptedBody: {
    flex: 1,
    gap: 2,
  },
  actionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 12,
  },
  actionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  actionInfo: {
    flex: 1,
    gap: 4,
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
  cardName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  previewText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 0,
  },
  metaItemFlex: {
    flexShrink: 1,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  dualButtons: {
    flexDirection: "row",
    gap: 10,
  },
  halfBtn: {
    flex: 1,
  },
  outlineBtn: {
    height: 40,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  solidBtn: {
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  solidBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  emptyBox: {
    paddingVertical: 48,
    alignItems: "center",
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});