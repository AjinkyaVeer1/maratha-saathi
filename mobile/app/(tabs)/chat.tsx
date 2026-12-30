import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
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
import { chatService } from "../../src/services/chat.service";

interface ConversationRow {
  id: string;
  peerId: string;
  peerName: string;
  peerMobile: string;
  peerEmail: string | null;
  peerCity: string | null;
  peerFamilyRelation: string | null;
  peerVerified: boolean;
  lastMessageText: string | null;
  updatedAt: string | null;
}

function normalizeConversation(raw: Record<string, unknown>): ConversationRow {
  return {
    id: String(raw.id ?? ""),
    peerId: String(raw.peer_id ?? ""),
    peerName: String(raw.peer_name ?? "Member").trim() || "Member",
    peerMobile: String(raw.peer_mobile ?? "").trim(),
    peerEmail:
      typeof raw.peer_email === "string" && raw.peer_email.trim()
        ? raw.peer_email.trim()
        : null,
    peerCity:
      typeof raw.peer_city === "string" && raw.peer_city.trim()
        ? raw.peer_city.trim()
        : null,
    peerFamilyRelation:
      typeof raw.peer_family_relation === "string" &&
      raw.peer_family_relation.trim()
        ? raw.peer_family_relation.trim()
        : null,
    peerVerified: raw.peer_verified === "Verified",
    lastMessageText:
      typeof raw.last_message_text === "string" ? raw.last_message_text : null,
    updatedAt:
      typeof raw.last_message_at === "string"
        ? raw.last_message_at
        : typeof raw.created_at === "string"
          ? raw.created_at
          : null,
  };
}

function formatDateLabel(iso: string | null): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ContactsInboxScreen() {
  const [items, setItems] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await chatService.getConversations();
      setItems(res.conversations.map(normalizeConversation).filter((c) => c.id));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load shared contact details."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadConversations(false);
    }, [loadConversations])
  );

  const handleCall = (mobile: string) => {
    const digits = mobile.replace(/[^\d+]/g, "");
    if (!digits) return;
    void Linking.openURL(`tel:${digits}`).catch(() => {});
  };

  const handleEmail = (email: string) => {
    if (!email) return;
    void Linking.openURL(`mailto:${encodeURIComponent(email)}`).catch(() => {});
  };

  const renderItem = ({ item }: { item: ConversationRow }) => {
    const dateLabel = formatDateLabel(item.updatedAt);

    return (
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/chat/[conversationId]",
            params: { conversationId: item.id },
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`View contact details for ${item.peerName}`}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(item.peerName)}</Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={styles.name}>
              {item.peerName}
            </Text>
            {item.peerVerified ? (
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={COLORS.accent}
              />
            ) : null}
            {dateLabel ? <Text style={styles.dateText}>{dateLabel}</Text> : null}
          </View>

          {item.peerCity || item.peerFamilyRelation ? (
            <Text numberOfLines={1} style={styles.metaText}>
              {[
                item.peerCity,
                item.peerFamilyRelation
                  ? `Managed by ${item.peerFamilyRelation}`
                  : null,
              ]
                .filter(Boolean)
                .join(" • ")}
            </Text>
          ) : null}

          {item.peerMobile ? (
            <Text numberOfLines={1} style={styles.contactLine}>
              Mobile: {item.peerMobile}
            </Text>
          ) : null}
          {item.peerEmail ? (
            <Text numberOfLines={1} style={styles.contactLine}>
              Email: {item.peerEmail}
            </Text>
          ) : null}

          <View style={styles.actionsRow}>
            {item.peerMobile ? (
              <Pressable
                onPress={() => handleCall(item.peerMobile)}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.actionChip,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="call-outline" size={14} color={COLORS.accent} />
                <Text style={styles.actionChipText}>Call</Text>
              </Pressable>
            ) : null}

            {item.peerEmail ? (
              <Pressable
                onPress={() => handleEmail(item.peerEmail!)}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.actionChip,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="mail-outline" size={14} color={COLORS.accent} />
                <Text style={styles.actionChipText}>Email</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Contacts</Text>
        <Text style={styles.subtitle}>
          Contact details appear here automatically when a request is accepted.
        </Text>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => {
              void loadConversations(false);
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
                void loadConversations(true);
              }}
              tintColor={COLORS.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name="people-outline"
                size={38}
                color={COLORS.placeholder}
              />
              <Text style={styles.emptyTitle}>No shared contacts yet</Text>
              <Text style={styles.emptySub}>
                Direct chat is disabled. Once you or a match accept a connect
                request, both contact cards are shared here automatically.
              </Text>
              <Pressable
                onPress={() => router.push("/(tabs)/requests")}
                style={({ pressed }) => [
                  styles.emptyBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.emptyBtnText}>View Requests</Text>
              </Pressable>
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
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    gap: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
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
  retryText: {
    fontSize: 12,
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
    paddingBottom: SPACING.lg,
    gap: 12,
  },
  emptyContainer: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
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
    gap: 3,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  name: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  dateText: {
    marginLeft: "auto",
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  contactLine: {
    fontSize: 12.5,
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  actionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.pillBg,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actionChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.pillText,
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
  emptyBtn: {
    marginTop: 6,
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
  pressed: {
    opacity: 0.85,
  },
});