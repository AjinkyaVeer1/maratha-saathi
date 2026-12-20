import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useMatchStore } from "../../src/store/matchStore";
import {
  getProfileCompletionPercentage,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

function calculateAgeFromDob(dob: string): number | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  const birth = new Date(year, month, day);
  if (
    birth.getFullYear() !== year ||
    birth.getMonth() !== month ||
    birth.getDate() !== day
  ) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

interface MenuRowProps {
  label: string;
  renderIcon: () => React.ReactNode;
  onPress: () => void;
  showDivider?: boolean;
}

function MenuRow({
  label,
  renderIcon,
  onPress,
  showDivider = true,
}: MenuRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.menuRow,
        showDivider && styles.menuDivider,
        pressed && styles.rowPressed,
      ]}
    >
      <View style={styles.menuIconCircle}>{renderIcon()}</View>
      <Text style={styles.menuLabel}>{label}</Text>
      <Ionicons
        name="chevron-forward"
        size={18}
        color={COLORS.textSecondary}
      />
    </Pressable>
  );
}

export default function ProfileTabScreen() {
  const memberId = useOnboardingStore((state) => state.memberId);
  const verificationStatus = useOnboardingStore(
    (state) => state.verificationStatus
  );
  const setVerificationStatus = useOnboardingStore(
    (state) => state.setVerificationStatus
  );
  const basicInfo = useOnboardingStore((state) => state.basicInfo);
  const address = useOnboardingStore((state) => state.address);
  const family = useOnboardingStore((state) => state.family);
  const education = useOnboardingStore((state) => state.education);
  const photos = useOnboardingStore((state) => state.photos);
  const idType = useOnboardingStore((state) => state.idType);
  const idNumber = useOnboardingStore((state) => state.idNumber);
  const idDocument = useOnboardingStore((state) => state.idDocument);

  const isPaidMember = useMatchStore((state) => state.isPaidMember);
  const activePlan = useMatchStore((state) => state.activePlan);
  const planExpiryLabel = useMatchStore((state) => state.planExpiryLabel);

  const completionPct = getProfileCompletionPercentage({
    basicInfo,
    address,
    family,
    education,
    photos,
    idType,
    idNumber,
    idDocument,
  });

  const displayName = basicInfo.fullName.trim() || "Prathamesh Patil";
  const computedAge = calculateAgeFromDob(basicInfo.dob) ?? 28;
  const displayCity =
    address.city.trim() || education.workingCity.trim() || "Pune";
  const displayRole = education.designation.trim() || "Software Engineer";
  const mainPhotoUri = photos.find((uri) => uri !== null) ?? null;
  const isVerified = verificationStatus === "verified";

  const planBadgeLabel = activePlan === "silver" ? "Silver" : "Gold";
  const planBannerTitle =
    activePlan === "silver"
      ? "Silver Plan"
      : activePlan === "gold"
        ? "Gold Plan"
        : "Free Plan";

  const handleToggleVerificationBadge = () => {
    const next = isVerified ? "pending" : "verified";
    Alert.alert(
      "Verification Status",
      `Preview badge is currently "${
        isVerified ? "Verified" : "Pending Manual Verification"
      }".`,
      [
        { text: "Close", style: "cancel" },
        {
          text: `Switch to ${isVerified ? "Pending" : "Verified"}`,
          onPress: () => setVerificationStatus(next),
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => router.replace("/(auth)/select-profile"),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <View style={styles.headerRow}>
          <Text style={styles.title}>My Profile</Text>
          <Text style={styles.memberId}>ID- {memberId}</Text>
        </View>

        {/* User Info Summary */}
        <View style={styles.summaryRow}>
          {mainPhotoUri ? (
            <Image
              source={{ uri: mainPhotoUri }}
              style={styles.avatar}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons name="person" size={32} color={COLORS.primary} />
            </View>
          )}

          <View style={styles.summaryInfo}>
            <Text numberOfLines={1} style={styles.userName}>
              {displayName}
            </Text>
            <Text numberOfLines={1} style={styles.userMeta}>
              {computedAge} • {displayCity} • {displayRole}
            </Text>

            <View style={styles.badgesRow}>
              <Pressable
                onPress={handleToggleVerificationBadge}
                style={[
                  styles.statusBadge,
                  isVerified ? styles.verifiedBadge : styles.pendingBadge,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    isVerified
                      ? styles.verifiedBadgeText
                      : styles.pendingBadgeText,
                  ]}
                >
                  {isVerified ? "Verified" : "Pending Manual Verification"}
                </Text>
              </Pressable>

              {isPaidMember ? (
                <View style={styles.goldBadge}>
                  <Text style={styles.goldBadgeText}>{planBadgeLabel}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {/* Membership Banner Card */}
        <View style={styles.planBanner}>
          <View style={styles.planInfo}>
            <Text style={styles.planTitle}>{planBannerTitle}</Text>
            <Text style={styles.planSubtitle}>
              {isPaidMember
                ? `Plan Ends on ${planExpiryLabel || "10 Sep 2027"}`
                : "Upgrade to unlock photos & unlimited connects"}
            </Text>
          </View>

          {isPaidMember ? (
            <Pressable
              onPress={() =>
                Alert.alert(
                  "Invoice",
                  "Invoice download will connect to your billing API."
                )
              }
              style={({ pressed }) => [
                styles.invoiceBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="download-outline" size={14} color="#FFFFFF" />
              <Text style={styles.invoiceBtnText}>Invoice</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push("/plans")}
              style={({ pressed }) => [
                styles.upgradePillBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.upgradePillText}>Upgrade</Text>
            </Pressable>
          )}
        </View>

        {/* Profile Completeness Card */}
        <View style={styles.completenessCard}>
          <View style={styles.completenessHeader}>
            <Text style={styles.completenessLabel}>Profile Completeness</Text>
            <Text style={styles.completenessPct}>{completionPct}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(Math.max(completionPct, 0), 100)}%` },
              ]}
            />
          </View>
        </View>

        {/* Menu List Card */}
        <View style={styles.menuCard}>
          <MenuRow
            label="Edit Profile"
            renderIcon={() => (
              <Ionicons
                name="person-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/profile/edit")}
          />

          <MenuRow
            label="Manage Photos"
            renderIcon={() => (
              <Ionicons
                name="image-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/profile/manage-photos")}
          />

          <MenuRow
            label="ID Verification"
            renderIcon={() => (
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/profile/id-verification")}
          />

          <MenuRow
            label="Partner Preferences"
            renderIcon={() => (
              <Ionicons
                name="options-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() =>
              router.push({
                pathname: "/preferences",
                params: { mode: "edit" },
              })
            }
          />

          <MenuRow
            label="Upgrade Plan"
            renderIcon={() => (
              <MaterialCommunityIcons
                name="crown-outline"
                size={19}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/plans")}
          />

          <MenuRow
            label="Privacy Policy"
            renderIcon={() => (
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/profile/privacy-policy")}
          />

          <MenuRow
            label="Terms of Service"
            renderIcon={() => (
              <Ionicons
                name="document-text-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/profile/terms")}
          />

          <MenuRow
            label="Help & Support"
            showDivider={false}
            renderIcon={() => (
              <Ionicons
                name="call-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/profile/help-support")}
          />
        </View>

        {/* Logout Button */}
        <Pressable
          onPress={handleLogout}
          accessibilityRole="button"
          accessibilityLabel="Logout"
          style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
        >
          <Text style={styles.logoutBtnText}>Logout</Text>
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
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.lg,
    gap: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  memberId: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.textSecondary,
    letterSpacing: 0.3,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 2,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  avatarFallback: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.pillBg,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryInfo: {
    flex: 1,
    gap: 3,
  },
  userName: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  userMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  verifiedBadge: {
    backgroundColor: COLORS.verifiedBg,
  },
  pendingBadge: {
    backgroundColor: COLORS.pendingBg,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  verifiedBadgeText: {
    color: COLORS.verifiedText,
  },
  pendingBadgeText: {
    color: COLORS.pendingText,
  },
  goldBadge: {
    backgroundColor: COLORS.goldBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  goldBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.goldIcon,
  },
  planBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  planInfo: {
    flex: 1,
    gap: 3,
  },
  planTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.gold,
  },
  planSubtitle: {
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.85)",
  },
  invoiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.planInvoiceBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  invoiceBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  upgradePillBtn: {
    backgroundColor: COLORS.gold,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  upgradePillText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#22180C",
  },
  completenessCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  completenessHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  completenessLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  completenessPct: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.accent,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.pillBg,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  menuCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  menuDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  menuIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  logoutBtn: {
    height: 46,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primary,
  },
  rowPressed: {
    backgroundColor: COLORS.illustrationBg,
  },
  pressed: {
    opacity: 0.85,
  },
});