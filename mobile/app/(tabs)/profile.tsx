import { type ReactNode, useCallback, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { useAuth } from "../../src/hooks/useAuth";
import { getProtectedMediaSource } from "../../src/services/api";
import { paymentService } from "../../src/services/payment.service";
import { useAuthStore } from "../../src/store/authStore";
import { useMatchStore } from "../../src/store/matchStore";
import {
  getProfileCompletionPercentage,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

function calculateAgeFromDob(dob: string): number | null {
  const trimmed = dob.trim();
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

  let day: number;
  let month: number;
  let year: number;

  if (dmy) {
    day = Number(dmy[1]);
    month = Number(dmy[2]) - 1;
    year = Number(dmy[3]);
  } else if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]) - 1;
    day = Number(iso[3]);
  } else {
    return null;
  }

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

function formatExpiryDate(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "";
  const ms = Date.parse(raw);
  if (Number.isNaN(ms)) return "";
  return new Date(ms).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

interface MenuRowProps {
  label: string;
  renderIcon: () => ReactNode;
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
  const token = useAuthStore((state) => state.token);
  const authUser = useAuthStore((state) => state.user);
  const { refreshUser, logout } = useAuth();
  const { profile, media, refreshProfile } = useProfile();

  const memberId = useOnboardingStore((state) => state.memberId);
  const basicInfo = useOnboardingStore((state) => state.basicInfo);
  const address = useOnboardingStore((state) => state.address);
  const family = useOnboardingStore((state) => state.family);
  const education = useOnboardingStore((state) => state.education);
  const photos = useOnboardingStore((state) => state.photos);
  const idType = useOnboardingStore((state) => state.idType);
  const idNumber = useOnboardingStore((state) => state.idNumber);
  const idDocument = useOnboardingStore((state) => state.idDocument);

  const planExpiryLabel = useMatchStore((state) => state.planExpiryLabel);

  const [refreshing, setRefreshing] = useState(false);
  const [failedAvatarId, setFailedAvatarId] = useState<string | null>(null);
  const [serverExpiryLabel, setServerExpiryLabel] = useState("");
  const [latestPayment, setLatestPayment] = useState<Record<
    string,
    unknown
  > | null>(null);

  const loadBillingSummary = useCallback(async () => {
    if (!useAuthStore.getState().token) return;
    try {
      const res = await paymentService.getHistory();
      setServerExpiryLabel(formatExpiryDate(res.activeSubscription?.expires_at));
      setLatestPayment(res.payments[0] ?? null);
    } catch {
      // Keep last known billing summary on transient failure
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void Promise.all([refreshProfile(), refreshUser(), loadBillingSummary()]);
    }, [refreshProfile, refreshUser, loadBillingSummary])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshProfile(), refreshUser(), loadBillingSummary()]);
    } finally {
      setRefreshing(false);
    }
  }, [refreshProfile, refreshUser, loadBillingSummary]);

  const serverPhotos = media.filter((m) => m.kind === "photo");
  const serverKyc = media.filter((m) => m.kind === "kyc_pan");
  const firstServerPhotoId = serverPhotos[0]?.id
    ? String(serverPhotos[0].id)
    : null;
  const localMainPhotoUri = photos.find((uri) => uri !== null) ?? null;

  const backendVerificationStatus =
    typeof profile?.verification_status === "string"
      ? profile.verification_status
      : (authUser?.verificationStatus ?? "Not Submitted");

  const isVerified = backendVerificationStatus === "Verified";
  const isPending = backendVerificationStatus === "Pending";

  const effectivePhotosForPct =
    !localMainPhotoUri && serverPhotos.length > 0
      ? ["__server__", ...photos.slice(1)]
      : photos;

  const hasSubmittedKyc = isVerified || isPending || serverKyc.length > 0;
  const completionPct = getProfileCompletionPercentage({
    basicInfo,
    address,
    family,
    education,
    photos: effectivePhotosForPct,
    idType,
    idNumber: idNumber || (hasSubmittedKyc ? "SUBMITTED" : ""),
    idDocument:
      idDocument ??
      (hasSubmittedKyc
        ? { uri: "__server__", name: "kyc", sizeLabel: "Submitted" }
        : null),
  });

  const displayMemberId = memberId || authUser?.id || "";
  const displayName =
    basicInfo.fullName.trim() ||
    (typeof profile?.name === "string" ? profile.name.trim() : "") ||
    authUser?.name?.trim() ||
    "Member";

  const computedAge =
    calculateAgeFromDob(basicInfo.dob) ??
    (typeof profile?.age === "number" && profile.age > 0 ? profile.age : null);

  const displayCity =
    address.city.trim() ||
    education.workingCity.trim() ||
    (typeof profile?.city === "string" ? profile.city.trim() : "");

  const displayRole =
    education.designation.trim() ||
    education.occupation.trim() ||
    (typeof profile?.profession === "string" ? profile.profession.trim() : "");

  const metaLine = [
    computedAge && computedAge > 0 ? String(computedAge) : null,
    displayCity || null,
    displayRole || null,
  ]
    .filter(Boolean)
    .join(" • ");

  const activePlan =
    authUser?.plan ??
    (typeof profile?.plan === "string"
      ? (profile.plan as "Free" | "Silver" | "Gold")
      : "Free");
  const isPaidMember = activePlan === "Silver" || activePlan === "Gold";
  const planBannerTitle = `${activePlan} Plan`;
  const effectiveExpiryLabel = serverExpiryLabel || planExpiryLabel;

  const kycRejectReason =
    typeof profile?.kyc_reject_reason === "string" &&
    profile.kyc_reject_reason.trim()
      ? profile.kyc_reject_reason.trim()
      : null;

  const verificationLabel = isVerified
    ? "Verified"
    : isPending
      ? "Pending Manual Verification"
      : "Not Verified";

  const handleVerificationPress = () => {
    if (isVerified) {
      Alert.alert(
        "ID Verified",
        "Your identity has been verified by the Maratha Saathi team."
      );
      return;
    }

    if (isPending) {
      Alert.alert(
        "Pending Verification",
        "Your ID document is currently under manual review by our team."
      );
      return;
    }

    Alert.alert(
      "ID Verification",
      kycRejectReason
        ? `Previous submission needed re-upload: ${kycRejectReason}`
        : "Upload your ID document to earn the Verified badge.",
      [
        { text: "Later", style: "cancel" },
        {
          text: "Verify Now",
          onPress: () => router.push("/profile/id-verification"),
        },
      ]
    );
  };

  const handleInvoicePress = () => {
    if (!latestPayment) {
      Alert.alert(
        "Invoice",
        "GST invoice download will be available once online billing is enabled."
      );
      return;
    }
    const amountPaise =
      typeof latestPayment.amount_paise === "number"
        ? latestPayment.amount_paise
        : 0;
    const ref =
      typeof latestPayment.gateway_ref === "string"
        ? latestPayment.gateway_ref
        : String(latestPayment.id ?? "");
    const dateStr = formatExpiryDate(latestPayment.created_at);

    Alert.alert(
      "Latest Payment",
      `Amount: ₹${Math.round(amountPaise / 100)}\nRef: ${ref}${dateStr ? `\nDate: ${dateStr}` : ""}\n\nPDF invoice downloads are coming soon.`
    );
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => {
          void (async () => {
            useMatchStore.getState().reset();
            await logout();
            router.replace("/(auth)/select-profile");
          })();
        },
      },
    ]);
  };

  const showServerAvatar = Boolean(
    !localMainPhotoUri &&
      firstServerPhotoId &&
      failedAvatarId !== firstServerPhotoId
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
        {/* Top Header */}
        <View style={styles.headerRow}>
          <Text style={styles.title}>My Profile</Text>
          {displayMemberId ? (
            <Text style={styles.memberId}>ID- {displayMemberId}</Text>
          ) : null}
        </View>

        {/* User Info Summary */}
        <View style={styles.summaryRow}>
          {localMainPhotoUri ? (
            <Image
              source={{ uri: localMainPhotoUri }}
              style={styles.avatar}
              resizeMode="cover"
            />
          ) : showServerAvatar && firstServerPhotoId ? (
            <Image
              source={getProtectedMediaSource(firstServerPhotoId, token)}
              style={styles.avatar}
              resizeMode="cover"
              onError={() => setFailedAvatarId(firstServerPhotoId)}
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
            {metaLine ? (
              <Text numberOfLines={1} style={styles.userMeta}>
                {metaLine}
              </Text>
            ) : null}

            <View style={styles.badgesRow}>
              <Pressable
                onPress={handleVerificationPress}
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
                  {verificationLabel}
                </Text>
              </Pressable>

              {isPaidMember ? (
                <View style={styles.goldBadge}>
                  <Text style={styles.goldBadgeText}>{activePlan}</Text>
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
                ? effectiveExpiryLabel
                  ? `Plan Ends on ${effectiveExpiryLabel}`
                  : "Membership active"
                : "Upgrade to unlock photos & unlimited connects"}
            </Text>
          </View>

          {isPaidMember ? (
            <Pressable
              onPress={handleInvoicePress}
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
            label="Privacy Settings"
            renderIcon={() => (
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/settings/privacy")}
          />

          <MenuRow
            label="Notification Settings"
            renderIcon={() => (
              <Ionicons
                name="notifications-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/settings/notifications")}
          />

          <MenuRow
            label="Blocked Users"
            renderIcon={() => (
              <Ionicons
                name="ban-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            )}
            onPress={() => router.push("/settings/blocked-users")}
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