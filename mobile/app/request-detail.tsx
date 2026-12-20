import {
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
import { router, useLocalSearchParams } from "expo-router";
import Svg, { Path } from "react-native-svg";
import { COLORS, RADIUS, SPACING } from "../src/constants/theme";
import { useMatchStore } from "../src/store/matchStore";

// Sample numbers keyed by request ID until connected to the backend API
// (in production, contact numbers should only be returned for accepted matches).
const SAMPLE_CONTACTS: Record<string, string[]> = {
  r1: ["9652314587", "7896532647"],
  r2: ["9822451034", "9423011892"],
  r3: ["9765120498", "9011223344"],
};

const FALLBACK_CONTACTS = ["9652314587", "7896532647"];

function SwastikaIcon({
  size = 18,
  color = COLORS.gunaText,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Traditional clockwise Hindu swastika */}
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
  const requests = useMatchStore((state) => state.requests);
  const profiles = useMatchStore((state) => state.profiles);

  const requestId =
    typeof params.requestId === "string" ? params.requestId : undefined;

  const request =
    requests.find((item) => item.id === requestId) ??
    requests.find((item) => item.status === "accepted") ??
    requests[0];

  const profile = request
    ? profiles.find((p) => p.id === request.profileId)
    : undefined;

  const contactNumbers =
    (request && SAMPLE_CONTACTS[request.id]) || FALLBACK_CONTACTS;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/requests");
    }
  };

  const handleCall = (number: string) => {
    Linking.openURL(`tel:${number}`).catch(() => {
      Alert.alert("Cannot place call", `Phone number: ${number}`);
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
      `Kundli / Ashtakoota compatibility matching for ${name} will open here once wired up.`
    );
  };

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

          {request.photoUrl ? (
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
              {request.name}, {request.age}
            </Text>

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons
                  name="resize-outline"
                  size={12}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.metaText}>{request.heightLabel}</Text>
              </View>

              <View style={styles.metaItem}>
                <Ionicons
                  name="location-outline"
                  size={12}
                  color={COLORS.textSecondary}
                />
                <Text numberOfLines={1} style={styles.metaText}>
                  {request.city}
                </Text>
              </View>

              <View style={[styles.metaItem, styles.metaItemFlex]}>
                <Ionicons
                  name="school-outline"
                  size={12}
                  color={COLORS.textSecondary}
                />
                <Text numberOfLines={1} style={styles.metaText}>
                  {request.education}
                </Text>
              </View>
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

        {/* Contact Details Card */}
        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Contact Details</Text>

          <View style={styles.phoneRow}>
            {contactNumbers.map((num, index) => (
              <View key={num} style={styles.phoneItem}>
                <Pressable
                  onPress={() => handleCall(num)}
                  hitSlop={6}
                  accessibilityRole="link"
                  accessibilityLabel={`Call ${num}`}
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <Text style={styles.contactNumber}>{num}</Text>
                </Pressable>
                {index < contactNumbers.length - 1 ? (
                  <Text style={styles.contactSeparator}>/</Text>
                ) : null}
              </View>
            ))}
          </View>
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
    gap: 8,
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
  phoneRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  phoneItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  contactNumber: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: 0.2,
  },
  contactSeparator: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginHorizontal: 2,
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