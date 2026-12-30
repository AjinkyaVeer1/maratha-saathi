import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Svg, { Path } from "react-native-svg";
import { COLORS, RADIUS, SPACING } from "../src/constants/theme";
import { getProtectedMediaSource } from "../src/services/api";
import { chatService } from "../src/services/chat.service";
import { useAuthStore } from "../src/store/authStore";
import { useMatchStore } from "../src/store/matchStore";

interface PeerContactDetails {
  conversationId: string;
  peerId: string;
  mobile: string;
  email: string | null;
  city: string | null;
  familyRelation: string | null;
  verified: boolean;
}

function SwastikaIcon({
  size = 18,
  color = COLORS.gunaText,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4V20M4 12H20M12 4H20M20 12V20M12 20H4M4 12V4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </Svg>
  );
}

export default function RequestDetailScreen() {
  const params = useLocalSearchParams<{ requestId?: string }>();
  const token = useAuthStore((state) => state.token);
  const requests = useMatchStore((state) => state.requests);
  const profiles = useMatchStore((state) => state.profiles);
  const savedProfiles = useMatchStore((state) => state.savedProfiles);
  const fetchRequests = useMatchStore((state) => state.fetchRequests);
  const fetchProfileDetail = useMatchStore((state) => state.fetchProfileDetail);

  const [peerContact, setPeerContact] = useState<PeerContactDetails | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [contactError, setContactError] = useState<string | null>(null);
  const [failedAvatar, setFailedAvatar] = useState(false);

  const requestId =
    typeof params.requestId === "string" ? params.requestId : undefined;

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setContactError(null);
    setFailedAvatar(false);

    try {
      await fetchRequests();
      const latestRequests = useMatchStore.getState().requests;
      const targetReq =
        (requestId
          ? latestRequests.find((item) => item.id === requestId)
          : undefined) ??
        latestRequests.find((item) => item.status === "accepted") ??
        latestRequests[0];

      if (!targetReq) {
        setPeerContact(null);
        return;
      }

      if (targetReq.status !== "accepted") {
        setPeerContact(null);
        await fetchProfileDetail(targetReq.profileId).catch(() => null);
        return;
      }

      const [convRes] = await Promise.all([
        chatService.getConversations(),
        fetchProfileDetail(targetReq.profileId).catch(() => null),
      ]);

      const matched = convRes.conversations.find(
        (c) => String(c.peer_id ?? "") === targetReq.profileId
      );

      if (matched) {
        setPeerContact({
          conversationId: String(matched.id ?? ""),
          peerId: String(matched.peer_id ?? ""),
          mobile:
            typeof matched.peer_mobile === "string"
              ? matched.peer_mobile.trim()
              : "",
          email:
            typeof matched.peer_email === "string" && matched.peer_email.trim()
              ? matched.peer_email.trim()
              : null,
          city:
            typeof matched.peer_city === "string" && matched.peer_city.trim()
              ? matched.peer_city.trim()
              : null,
          familyRelation:
            typeof matched.peer_family_relation === "string" &&
            matched.peer_family_relation.trim()
              ? matched.peer_family_relation.trim()
              : null,
          verified: matched.peer_verified === "Verified",
        });
      } else {
        setPeerContact(null);
      }
    } catch (err) {
      setContactError(
        err instanceof Error ? err.message : "Could not load contact details."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchRequests, fetchProfileDetail, requestId]);

  useFocusEffect(
    useCallback(() => {
      void loadDetails();
    }, [loadDetails])
  );

  const request =
    (requestId ? requests.find((item) => item.id === requestId) : undefined) ??
    requests.find((item) => item.status === "accepted") ??
    requests[0];

  const profile = request
    ? (profiles.find((p) => p.id === request.profileId) ??
      savedProfiles.find((p) => p.id === request.profileId))
    : undefined;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/requests");
    }
  };

  const handleCall = (number: string) => {
    const digits = number.replace(/[^\d+]/g, "");
    if (!digits) return;
    Linking.openURL(`tel:${digits}`).catch(() => {
      Alert.alert("Cannot place call", `Phone number: ${number}`);
    });
  };

  const handleEmail = (email: string) => {
    Linking.openURL(`mailto:${encodeURIComponent(email)}`).catch(() => {
      Alert.alert("Cannot open email", `Email address: ${email}`);
    });
  };

  const handleViewProfile = () => {
    if (!request) return;
    router.push({
      pathname: "/view-profile",
      params: {
        profileId: request.profileId,
        requestId: request.id,
        from: "request-detail",
      },
    });
  };

  const handleCheckGunaMilan = () => {
    const name = request?.name ?? "this match";
    Alert.alert(
      "Check Guna Milan",
      `Kundli compatibility for ${name} will appear here once horoscope details and the Guna Milan matrix are configured.`
    );
  };

  if (loading && !request) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.emptyWrap}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (!request) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Request details not found.</Text>
          <Pressable onPress={handleBack} style={styles.backFallbackBtn}>
            <Text style={styles.backFallbackText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const displayAge = request.age > 0 ? request.age : (profile?.age ?? 0);
  const displayHeight = request.heightLabel || profile?.heightLabel || "";
  const displayCity = request.city || profile?.city || peerContact?.city || "";
  const displayEducation = request.education || profile?.education || "";
  const serverMediaId =
    !failedAvatar && profile?.primaryPhotoId ? profile.primaryPhotoId : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Profile Header */}
        <View style={styles.headerRow}>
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

          {serverMediaId ? (
            <Image
              source={getProtectedMediaSource(serverMediaId, token)}
              style={styles.avatar}
              resizeMode="cover"
              onError={() => setFailedAvatar(true)}
            />
          ) : request.photoUrl ? (
            <Image
              source={{ uri: request.photoUrl }}
              style={styles.avatar}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons name="person" size={26} color={COLORS.primary} />
            </View>
          )}

          <View style={styles.headerInfo}>
            <Text numberOfLines={1} style={styles.nameText}>
              {request.name}
              {displayAge > 0 ? `, ${displayAge}` : ""}
            </Text>

            {displayHeight || displayCity || displayEducation ? (
              <View style={styles.metaRow}>
                {displayHeight ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="resize-outline"
                      size={12}
                      color={COLORS.textSecondary}
                    />
                    <Text style={styles.metaText}>{displayHeight}</Text>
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

                {displayEducation ? (
                  <View style={[styles.metaItem, styles.metaItemFlex]}>
                    <Ionicons
                      name="school-outline"
                      size={12}
                      color={COLORS.textSecondary}
                    />
                    <Text numberOfLines={1} style={styles.metaText}>
                      {displayEducation}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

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

        {/* Contact Details Card */}
        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Contact Details</Text>

          {loading ? (
            <ActivityIndicator
              size="small"
              color={COLORS.accent}
              style={styles.cardLoader}
            />
          ) : contactError ? (
            <View style={styles.contactStateRow}>
              <Text style={styles.contactNote}>{contactError}</Text>
              <Pressable
                onPress={() => {
                  void loadDetails();
                }}
                hitSlop={8}
              >
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : request.status !== "accepted" ? (
            <Text style={styles.contactNote}>
              Contact details are shared automatically once this connect request
              is accepted.
            </Text>
          ) : peerContact && (peerContact.mobile || peerContact.email) ? (
            <View style={styles.contactValues}>
              {peerContact.mobile ? (
                <Pressable
                  onPress={() => handleCall(peerContact.mobile)}
                  hitSlop={6}
                  accessibilityRole="link"
                  accessibilityLabel={`Call ${peerContact.mobile}`}
                  style={({ pressed }) => [
                    styles.contactValueRow,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name="call-outline"
                    size={16}
                    color={COLORS.accent}
                  />
                  <Text selectable style={styles.contactNumber}>
                    {peerContact.mobile}
                  </Text>
                </Pressable>
              ) : null}

              {peerContact.email ? (
                <Pressable
                  onPress={() => handleEmail(peerContact.email!)}
                  hitSlop={6}
                  accessibilityRole="link"
                  accessibilityLabel={`Email ${peerContact.email}`}
                  style={({ pressed }) => [
                    styles.contactValueRow,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={16}
                    color={COLORS.accent}
                  />
                  <Text selectable style={styles.contactEmail}>
                    {peerContact.email}
                  </Text>
                </Pressable>
              ) : null}

              {peerContact.familyRelation ? (
                <Text style={styles.contactNote}>
                  Managed by: {peerContact.familyRelation}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text style={styles.contactNote}>
              Contact details are currently unavailable for this match.
            </Text>
          )}
        </View>

        {/* Check Guna Milan Button */}
        <Pressable
          onPress={handleCheckGunaMilan}
          accessibilityRole="button"
          accessibilityLabel="Check Guna Milan"
          style={({ pressed }) => [styles.gunaBtn, pressed && styles.pressed]}
        >
          <SwastikaIcon size={17} color={COLORS.gunaText} />
          <Text style={styles.gunaBtnText}>Check Guna Milan</Text>
          <SwastikaIcon size={17} color={COLORS.gunaText} />
        </Pressable>
      </ScrollView>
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
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  backBtn: {
    width: 28,
    height: 54,
    alignItems: "flex-start",
    justifyContent: "flex-start",
    paddingTop: 2,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 10,
  },
  avatarFallback: {
    width: 54,
    height: 54,
    borderRadius: 10,
    backgroundColor: COLORS.pillBg,
    alignItems: "center",
    justifyContent: "center",
  },
  headerInfo: {
    flex: 1,
    gap: 5,
  },
  nameText: {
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
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  viewProfilePill: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginTop: 6,
  },
  viewProfileText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
  },
  contactCard: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 10,
    shadowColor: "#1F1617",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  contactTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  cardLoader: {
    alignSelf: "flex-start",
  },
  contactStateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  contactValues: {
    gap: 8,
  },
  contactValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  contactNumber: {
    fontSize: 14.5,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: 0.2,
  },
  contactEmail: {
    fontSize: 13.5,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  contactNote: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  retryText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
  gunaBtn: {
    marginTop: SPACING.md,
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.gunaBg,
    borderWidth: 1,
    borderColor: COLORS.gunaBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  gunaBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.gunaText,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  backFallbackBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backFallbackText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.accent,
  },
  pressed: {
    opacity: 0.8,
  },
});