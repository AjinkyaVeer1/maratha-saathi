import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { chatService, type PeerContact } from "../../src/services/chat.service";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatSharedDate(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "";
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw.trim())
    ? `${raw.trim().replace(" ", "T")}Z`
    : raw.trim();
  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) return "";
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ContactDetailsScreen() {
  const params = useLocalSearchParams<{ conversationId?: string | string[] }>();
  const conversationId = Array.isArray(params.conversationId)
    ? (params.conversationId[0] ?? "")
    : (params.conversationId ?? "");

  const [peer, setPeer] = useState<PeerContact | null>(null);
  const [sharedDate, setSharedDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadContact = useCallback(
    async (isRefresh = false) => {
      if (!conversationId) {
        setError("Contact record ID is missing.");
        setLoading(false);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await chatService.getMessages(conversationId);
        setPeer(res.peer);
        setSharedDate(formatSharedDate(res.conversation?.created_at));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load contact details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [conversationId]
  );

  useFocusEffect(
    useCallback(() => {
      void loadContact(false);
    }, [loadContact])
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/chat");
    }
  };

  const handleCall = (mobile: string) => {
    const digits = mobile.replace(/[^\d+]/g, "");
    if (!digits) return;
    void Linking.openURL(`tel:${digits}`).catch(() => {
      Alert.alert("Unable to place call", "Could not open the phone dialer.");
    });
  };

  const handleSms = (mobile: string) => {
    const digits = mobile.replace(/[^\d+]/g, "");
    if (!digits) return;
    void Linking.openURL(`sms:${digits}`).catch(() => {
      Alert.alert("Unable to open messages", "Could not open your SMS app.");
    });
  };

  const handleEmail = (email: string) => {
    void Linking.openURL(`mailto:${encodeURIComponent(email)}`).catch(() => {
      Alert.alert("Unable to open email", "Could not open your mail app.");
    });
  };

  const handleShare = async () => {
    if (!peer) return;
    const lines = [
      peer.name || "Member",
      peer.mobile ? `Mobile: ${peer.mobile}` : null,
      peer.email ? `Email: ${peer.email}` : null,
      peer.city ? `City: ${peer.city}` : null,
    ].filter(Boolean);

    try {
      await Share.share({ message: lines.join("\n") });
    } catch {
      // Dismissed or unavailable
    }
  };

  const peerName = peer?.name?.trim() || "Member";
  const isVerified = peer?.verification_status === "Verified";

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
        <Text style={styles.headerTitle}>Contact Details</Text>
      </View>

      {loading && !peer && !error ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : error && !peer ? (
        <View style={styles.centerState}>
          <Ionicons
            name="lock-closed-outline"
            size={36}
            color={COLORS.placeholder}
          />
          <Text style={styles.emptyTitle}>Contact unavailable</Text>
          <Text style={styles.emptySub}>{error}</Text>
          <Pressable
            onPress={() => {
              void loadContact(false);
            }}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : !peer ? (
        <View style={styles.centerState}>
          <Text style={styles.emptyTitle}>No contact details found</Text>
          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryBtnText}>Go Back</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void loadContact(true);
              }}
              tintColor={COLORS.accent}
            />
          }
        >
          {/* Member summary */}
          <View style={styles.card}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(peerName)}</Text>
              </View>
              <View style={styles.profileInfo}>
                <View style={styles.nameRow}>
                  <Text numberOfLines={1} style={styles.name}>
                    {peerName}
                  </Text>
                  {isVerified ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={COLORS.accent}
                    />
                  ) : null}
                </View>

                {peer.city || peer.family_relation ? (
                  <Text style={styles.metaText}>
                    {[
                      peer.city,
                      peer.family_relation
                        ? `Managed by ${peer.family_relation}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </Text>
                ) : null}

                {sharedDate ? (
                  <Text style={styles.sharedDate}>
                    Shared on {sharedDate}
                  </Text>
                ) : null}
              </View>
            </View>

            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/view-profile",
                  params: { profileId: peer.id },
                })
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.outlineBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="person-outline"
                size={16}
                color={COLORS.textPrimary}
              />
              <Text style={styles.outlineBtnText}>View Full Profile</Text>
            </Pressable>
          </View>

          {/* Shared contact info */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Shared Contact Information</Text>

            {peer.mobile ? (
              <View style={styles.infoRow}>
                <View style={styles.infoIconCircle}>
                  <Ionicons
                    name="call-outline"
                    size={18}
                    color={COLORS.textPrimary}
                  />
                </View>
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoLabel}>Mobile Number</Text>
                  <Text selectable style={styles.infoValue}>
                    {peer.mobile}
                  </Text>
                </View>
              </View>
            ) : null}

            {peer.email ? (
              <View style={styles.infoRow}>
                <View style={styles.infoIconCircle}>
                  <Ionicons
                    name="mail-outline"
                    size={18}
                    color={COLORS.textPrimary}
                  />
                </View>
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoLabel}>Email Address</Text>
                  <Text selectable style={styles.infoValue}>
                    {peer.email}
                  </Text>
                </View>
              </View>
            ) : null}

            <View style={styles.actionsGrid}>
              {peer.mobile ? (
                <Pressable
                  onPress={() => handleCall(peer.mobile)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.actionBtnPrimary,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name="call-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.actionBtnPrimaryText}>Call</Text>
                </Pressable>
              ) : null}

              {peer.mobile ? (
                <Pressable
                  onPress={() => handleSms(peer.mobile)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.actionChip,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name="chatbox-outline"
                    size={16}
                    color={COLORS.pillText}
                  />
                  <Text style={styles.actionChipText}>SMS</Text>
                </Pressable>
              ) : null}

              {peer.email ? (
                <Pressable
                  onPress={() => handleEmail(peer.email!)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.actionChip,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={16}
                    color={COLORS.pillText}
                  />
                  <Text style={styles.actionChipText}>Email</Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => {
                  void handleShare();
                }}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.actionChip,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name="share-outline"
                  size={16}
                  color={COLORS.pillText}
                />
                <Text style={styles.actionChipText}>Share</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.noticeBox}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={COLORS.accent}
            />
            <Text style={styles.noticeText}>
              In-app messaging is disabled. Contact details are exchanged
              automatically when a connect request is accepted so families can
              reach out directly.
            </Text>
          </View>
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
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
    gap: 10,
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
  primaryBtn: {
    marginTop: 4,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 14,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.accent,
  },
  profileInfo: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  name: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  metaText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  sharedDate: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  outlineBtn: {
    height: 42,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  infoIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextWrap: {
    flex: 1,
    gap: 2,
  },
  infoLabel: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  actionBtnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.full,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  actionBtnPrimaryText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  actionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.pillBg,
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  actionChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.pillText,
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: COLORS.noticeBg,
    borderWidth: 1,
    borderColor: COLORS.noticeBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});