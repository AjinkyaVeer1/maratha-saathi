import { type ComponentProps, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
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
import { useAuthStore } from "../../src/store/authStore";
import { useMatchStore } from "../../src/store/matchStore";
import {
  type ManagedBy,
  type ProfileRelation,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type IconName = ComponentProps<typeof Ionicons>["name"];

const MANAGER_OPTIONS: ReadonlyArray<{
  id: ManagedBy;
  title: string;
  description: string;
  icon: IconName;
}> = [
  {
    id: "self",
    title: "Managed by Self",
    description: "You manage your profile and connect requests directly.",
    icon: "person-outline",
  },
  {
    id: "family",
    title: "Managed by Family",
    description: "Parents or relatives manage this profile on your behalf.",
    icon: "people-outline",
  },
];

const RELATION_OPTIONS: ReadonlyArray<{ id: ProfileRelation; label: string }> = [
  { id: "son", label: "Son" },
  { id: "daughter", label: "Daughter" },
  { id: "sibling", label: "Sibling" },
  { id: "relative", label: "Relative" },
];

export default function AccountSettingsScreen() {
  const authUser = useAuthStore((s) => s.user);
  const { refreshUser, logout } = useAuth();
  const { profile, refreshProfile } = useProfile();

  const memberId = useOnboardingStore((s) => s.memberId);
  const mobileNumber = useOnboardingStore((s) => s.mobileNumber);
  const basicEmail = useOnboardingStore((s) => s.basicInfo.email);
  const managedBy = useOnboardingStore((s) => s.managedBy);
  const relation = useOnboardingStore((s) => s.relation);
  const saving = useOnboardingStore((s) => s.saving);
  const syncToBackend = useOnboardingStore((s) => s.syncToBackend);

  const [draftManagedBy, setDraftManagedBy] = useState<ManagedBy>(
    managedBy ?? "self"
  );
  const [draftRelation, setDraftRelation] = useState<ProfileRelation | null>(
    relation
  );
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!dirty && !saving) {
        void Promise.all([refreshProfile(), refreshUser()]);
      }
    }, [dirty, saving, refreshProfile, refreshUser])
  );

  useEffect(() => {
    if (!dirty && !saving) {
      setDraftManagedBy(managedBy ?? "self");
      setDraftRelation(relation);
    }
  }, [managedBy, relation, dirty, saving]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/settings");
    }
  };

  const handleSelectManager = (next: ManagedBy) => {
    setDirty(true);
    setSaveError(null);
    setSaveSuccess(false);
    setDraftManagedBy(next);
    if (next === "self") {
      setDraftRelation(null);
    }
  };

  const handleSelectRelation = (next: ProfileRelation) => {
    setDirty(true);
    setSaveError(null);
    setSaveSuccess(false);
    setDraftRelation(next);
  };

  const handleSaveManagement = async () => {
    if (saving) return;

    if (draftManagedBy === "family" && !draftRelation) {
      setSaveError("Select your relation for a family-managed profile.");
      return;
    }

    const store = useOnboardingStore.getState();
    const prevSnapshot = {
      managedBy: store.managedBy,
      relation: store.relation,
      basicInfo: store.basicInfo,
    };

    setSaveError(null);
    setSaveSuccess(false);

    store.setManagedBy(draftManagedBy);
    store.setRelation(draftManagedBy === "family" ? draftRelation : null);

    try {
      await syncToBackend();
      setDirty(false);
      setSaveSuccess(true);
      await refreshProfile().catch(() => {});
    } catch (err) {
      useOnboardingStore.setState(prevSnapshot);
      setSaveError(
        err instanceof Error
          ? err.message
          : "Could not save profile management setting."
      );
    }
  };

  const performLogout = async () => {
    useMatchStore.getState().reset();
    await logout();
    router.replace("/(auth)/select-profile");
  };

  const handleLogout = () => {
    if (Platform.OS === "web") {
      const confirmFn = (globalThis as { confirm?: (msg: string) => boolean })
        .confirm;
      if (!confirmFn || confirmFn("Are you sure you want to log out?")) {
        void performLogout();
      }
      return;
    }

    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => {
          void performLogout();
        },
      },
    ]);
  };

  const displayMemberId = memberId || authUser?.id || "Not assigned";
  const displayMobile =
    authUser?.mobile ||
    mobileNumber ||
    (typeof profile?.mobile === "string" ? profile.mobile : "") ||
    "Not added";
  const displayEmail =
    basicEmail.trim() ||
    (typeof profile?.email === "string" ? profile.email.trim() : "") ||
    "Not added";

  const verificationStatus =
    typeof profile?.verification_status === "string"
      ? profile.verification_status
      : (authUser?.verificationStatus ?? "Not Submitted");
  const isVerified = verificationStatus === "Verified";
  const isPending = verificationStatus === "Pending";

  const activePlan =
    authUser?.plan ??
    (typeof profile?.plan === "string"
      ? (profile.plan as "Free" | "Silver" | "Gold")
      : "Free");
  const isPaid = activePlan === "Silver" || activePlan === "Gold";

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
        <Text style={styles.title}>Account</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Account Overview */}
        <Text style={styles.sectionTitle}>Account Details</Text>
        <View style={styles.card}>
          <View style={[styles.detailRow, styles.rowDivider]}>
            <Text style={styles.detailLabel}>Member ID</Text>
            <Text style={styles.detailValue}>{displayMemberId}</Text>
          </View>
          <View style={[styles.detailRow, styles.rowDivider]}>
            <Text style={styles.detailLabel}>Registered Mobile</Text>
            <Text style={styles.detailValue}>{displayMobile}</Text>
          </View>
          <View style={[styles.detailRow, styles.rowDivider]}>
            <Text style={styles.detailLabel}>Email</Text>
            <Text numberOfLines={1} style={styles.detailValue}>
              {displayEmail}
            </Text>
          </View>
          <View style={[styles.detailRow, styles.rowDivider]}>
            <Text style={styles.detailLabel}>ID Verification</Text>
            <View
              style={[
                styles.badge,
                isVerified ? styles.verifiedBadge : styles.pendingBadge,
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  isVerified
                    ? styles.verifiedBadgeText
                    : styles.pendingBadgeText,
                ]}
              >
                {isVerified ? "Verified" : isPending ? "Pending" : "Not Verified"}
              </Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Membership Plan</Text>
            <View
              style={[styles.badge, isPaid ? styles.goldBadge : styles.neutralBadge]}
            >
              <Text
                style={[
                  styles.badgeText,
                  isPaid ? styles.goldBadgeText : styles.neutralBadgeText,
                ]}
              >
                {activePlan}
              </Text>
            </View>
          </View>
        </View>

        {/* Profile Management Switcher */}
        <Text style={styles.sectionTitle}>Profile Management</Text>
        <View
          style={styles.radioGroup}
          accessibilityRole="radiogroup"
          accessibilityLabel="Who is managing this profile"
        >
          {MANAGER_OPTIONS.map((option) => {
            const selected = draftManagedBy === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => handleSelectManager(option.id)}
                disabled={saving}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [
                  styles.radioCard,
                  selected ? styles.radioCardSelected : styles.radioCardDefault,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.radioIconBox}>
                  <Ionicons
                    name={option.icon}
                    size={18}
                    color={COLORS.textPrimary}
                  />
                </View>
                <View style={styles.radioTextWrap}>
                  <Text style={styles.rowLabel}>{option.title}</Text>
                  <Text style={styles.rowDesc}>{option.description}</Text>
                </View>
                <View
                  style={[
                    styles.radioOuter,
                    selected
                      ? styles.radioOuterSelected
                      : styles.radioOuterDefault,
                  ]}
                >
                  {selected ? <View style={styles.radioInner} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {draftManagedBy === "family" ? (
          <View style={styles.relationSection}>
            <Text style={styles.relationLabel}>Relation</Text>
            <View style={styles.chipsWrap}>
              {RELATION_OPTIONS.map((item) => {
                const active = draftRelation === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleSelectRelation(item.id)}
                    disabled={saving}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {saveError ? (
          <Text style={styles.errorText} accessibilityRole="alert">
            {saveError}
          </Text>
        ) : saveSuccess ? (
          <Text style={styles.successText}>Profile management updated.</Text>
        ) : null}

        <Pressable
          onPress={() => {
            void handleSaveManagement();
          }}
          disabled={saving || !dirty}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.saveBtn,
            (saving || !dirty) && styles.saveBtnDisabled,
            !saving && dirty && pressed && styles.pressed,
          ]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.saveBtnText}>Save Management Setting</Text>
          )}
        </Pressable>

        {/* Quick Account Actions */}
        <Text style={styles.sectionTitle}>Manage Account</Text>
        <View style={styles.card}>
          <Pressable
            onPress={() => router.push("/profile/edit")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.linkRow,
              styles.rowDivider,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.linkIconCircle}>
              <Ionicons
                name="create-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            </View>
            <Text style={styles.linkLabel}>Edit Profile Details</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={() => router.push("/profile/id-verification")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.linkRow,
              styles.rowDivider,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.linkIconCircle}>
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            </View>
            <Text style={styles.linkLabel}>ID Verification</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={() => router.push("/plans")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.linkRow,
              styles.rowDivider,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.linkIconCircle}>
              <MaterialCommunityIcons
                name="crown-outline"
                size={19}
                color={COLORS.textPrimary}
              />
            </View>
            <Text style={styles.linkLabel}>Upgrade / Manage Plan</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={() => router.push("/profile/delete-profile")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.linkRow,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.linkIconCircle}>
              <Ionicons
                name="trash-outline"
                size={18}
                color={COLORS.danger}
              />
            </View>
            <Text style={[styles.linkLabel, styles.dangerLabel]}>
              Delete Profile
            </Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </Pressable>
        </View>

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
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  detailLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  detailValue: {
    flexShrink: 1,
    fontSize: 13.5,
    fontWeight: "600",
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  badge: {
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
  goldBadge: {
    backgroundColor: COLORS.goldBg,
  },
  neutralBadge: {
    backgroundColor: COLORS.pillBg,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  verifiedBadgeText: {
    color: COLORS.verifiedText,
  },
  pendingBadgeText: {
    color: COLORS.pendingText,
  },
  goldBadgeText: {
    color: COLORS.goldIcon,
  },
  neutralBadgeText: {
    color: COLORS.pillText,
  },
  radioGroup: {
    gap: 10,
  },
  radioCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  radioCardDefault: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  radioCardSelected: {
    backgroundColor: COLORS.noticeBg,
    borderColor: COLORS.noticeBorder,
  },
  radioIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  radioTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 13.5,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  rowDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.textSecondary,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterDefault: {
    borderColor: COLORS.dotActive,
  },
  radioOuterSelected: {
    borderColor: COLORS.accent,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.accent,
  },
  relationSection: {
    gap: 8,
  },
  relationLabel: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
  },
  successText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.verifiedText,
  },
  saveBtn: {
    height: 46,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  linkIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  linkLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  dangerLabel: {
    color: COLORS.danger,
  },
  logoutBtn: {
    height: 48,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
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