import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import {
  chatService,
  type PeerContact,
} from "../../src/services/chat.service";

function extractFormMobile(peer: PeerContact | null): string {
  if (!peer) return "";
  return peer.form_mobile?.trim() || peer.parent_mobile?.trim() || "";
}

export default function ContactDetailsScreen() {
  const params = useLocalSearchParams<{
    conversationId?: string | string[];
    profileId?: string | string[];
    name?: string | string[];
    age?: string | string[];
    heightLabel?: string | string[];
    city?: string | string[];
    education?: string | string[];
    photoUrl?: string | string[];
    loginMobile?: string | string[];
    formMobile?: string | string[];
  }>();

  const pick = (v?: string | string[]) =>
    Array.isArray(v) ? (v[0] ?? "") : (v ?? "");

  const conversationId = pick(params.conversationId);
  const paramProfileId = pick(params.profileId);
  const paramName = pick(params.name);
  const paramAge = pick(params.age);
  const paramHeight = pick(params.heightLabel);
  const paramCity = pick(params.city);
  const paramEducation = pick(params.education);
  const paramPhotoUrl = pick(params.photoUrl);
  const paramLoginMobile = pick(params.loginMobile);
  const paramFormMobile = pick(params.formMobile);

  const [peer, setPeer] = useState<PeerContact | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadContact = useCallback(
    async (isRefresh = false) => {
      if (!conversationId) {
        setLoading(false);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const res = await chatService.getMessages(conversationId);
        setPeer(res.peer);
      } catch {
        // Silent fallback so no error UI is shown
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

  const displayName = (peer?.name || paramName || "Member").trim();
  const displayAge = paramAge ? `, ${paramAge}` : "";
  const displayCity = (peer?.city || paramCity || "").trim();

  const loginMobile = (peer?.mobile || paramLoginMobile || "").trim();
  const formMobile = (extractFormMobile(peer) || paramFormMobile || "").trim();

  const uniqueNumbers = useMemo(() => {
    const list = [loginMobile, formMobile].filter(Boolean);
    return Array.from(new Set(list));
  }, [loginMobile, formMobile]);

  const contactNumbersText =
    uniqueNumbers.length > 0 ? uniqueNumbers.join("/") : "Not available";

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/requests");
    }
  };

  const handleCall = () => {
    const primary = uniqueNumbers[0];
    if (!primary) return;
    const digits = primary.replace(/[^\d+]/g, "");
    if (!digits) return;
    void Linking.openURL(`tel:${digits}`).catch(() => {});
  };

  const handleViewProfile = () => {
    const profileId = peer?.id || paramProfileId;
    if (!profileId) return;
    router.push({
      pathname: "/view-profile",
      params: { profileId },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      {loading && !peer && !paramName ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.accent} />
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
          {/* Header matching reference */}
          <View style={styles.header}>
            <Pressable
              onPress={handleBack}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            >
              <Ionicons
                name="chevron-back"
                size={22}
                color={COLORS.textPrimary}
              />
            </Pressable>

            {paramPhotoUrl ? (
              <Image source={{ uri: paramPhotoUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Ionicons name="person" size={22} color={COLORS.primary} />
              </View>
            )}

            <View style={styles.headerInfo}>
              <Text numberOfLines={1} style={styles.name}>
                {displayName}
                {displayAge}
              </Text>

              <View style={styles.metaRow}>
                {paramHeight ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="resize-outline"
                      size={12}
                      color={COLORS.textSecondary}
                    />
                    <Text style={styles.metaText}>{paramHeight}</Text>
                  </View>
                ) : null}

                {displayCity ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="location-outline"
                      size={12}
                      color={COLORS.textSecondary}
                    />
                    <Text numberOfLines={1} style={styles.metaText}>
                      {displayCity}
                    </Text>
                  </View>
                ) : null}

                {paramEducation ? (
                  <View style={[styles.metaItem, styles.metaItemFlex]}>
                    <Ionicons
                      name="school-outline"
                      size={12}
                      color={COLORS.textSecondary}
                    />
                    <Text numberOfLines={1} style={styles.metaText}>
                      {paramEducation}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Pressable
                onPress={handleViewProfile}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.viewProfilePill,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.viewProfileText}>View Profile</Text>
              </Pressable>
            </View>
          </View>

          {/* Contact Details card */}
          <Pressable
            onPress={handleCall}
            disabled={uniqueNumbers.length === 0}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.contactCard,
              pressed && uniqueNumbers.length > 0 && styles.pressed,
            ]}
          >
            <Text style={styles.cardTitle}>Contact Details</Text>
            <Text selectable style={styles.phoneText}>
              {contactNumbersText}
            </Text>
          </Pressable>

          {/* Check Guna Milan bar */}
          <Pressable
            onPress={() =>
              Alert.alert("Coming Soon", "Guna Milan will be available soon.")
            }
            accessibilityRole="button"
            style={({ pressed }) => [styles.gunaBtn, pressed && styles.pressed]}
          >
            <Text style={styles.gunaSymbol}>卐</Text>
            <Text style={styles.gunaText}>Check Guna Milan</Text>
            <Text style={styles.gunaSymbol}>卐</Text>
          </Pressable>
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
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  backBtn: {
    width: 28,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.pillBg,
    alignItems: "center",
    justifyContent: "center",
  },
  headerInfo: {
    flex: 1,
    gap: 6,
  },
  name: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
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
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  viewProfilePill: {
    alignSelf: "flex-start",
    backgroundColor: "#FCECE4",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginTop: 2,
  },
  viewProfileText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
  },
  contactCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  phoneText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
    letterSpacing: 0.2,
  },
  gunaBtn: {
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: "#E8DFE5",
    borderWidth: 1,
    borderColor: "#D6C9D2",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  gunaText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4A2E3F",
  },
  gunaSymbol: {
    fontSize: 16,
    color: "#4A2E3F",
  },
  pressed: {
    opacity: 0.85,
  },
});