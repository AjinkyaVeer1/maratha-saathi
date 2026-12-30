import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { profileService } from "../../src/services/profile.service";
import {
  type PhotoVisibility,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

interface PrivacyFormState {
  photoVisibility: PhotoVisibility;
  showIncome: boolean;
  showHoroscope: boolean;
  showFamilyDetails: boolean;
  hideFromSearch: boolean;
}

const VISIBILITY_OPTIONS: ReadonlyArray<{
  value: PhotoVisibility;
  label: string;
  description: string;
}> = [
  {
    value: "all",
    label: "Visible to all members",
    description: "Any active member browsing matches can view your photos.",
  },
  {
    value: "premium",
    label: "Visible to premium members",
    description: "Only Silver and Gold members can view your unblurred photos.",
  },
];

function readBoolean(raw: unknown, fallback: boolean): boolean {
  return typeof raw === "boolean" ? raw : fallback;
}

function readPrivacyState(
  profile: Record<string, unknown> | null,
  fallbackVisibility: PhotoVisibility
): PrivacyFormState {
  const obj =
    profile?.privacyPrefs && typeof profile.privacyPrefs === "object"
      ? (profile.privacyPrefs as Record<string, unknown>)
      : {};

  const visibility: PhotoVisibility =
    obj.photoVisibility === "all" || obj.photoVisibility === "premium"
      ? obj.photoVisibility
      : fallbackVisibility;

  return {
    photoVisibility: visibility,
    showIncome: readBoolean(obj.showIncome, true),
    showHoroscope: readBoolean(obj.showHoroscope, true),
    showFamilyDetails: readBoolean(obj.showFamilyDetails, true),
    hideFromSearch: readBoolean(obj.hideFromSearch, false),
  };
}

interface ToggleRowProps {
  label: string;
  description: string;
  value: boolean;
  disabled?: boolean;
  showDivider?: boolean;
  onValueChange: (next: boolean) => void;
}

function ToggleRow({
  label,
  description,
  value,
  disabled,
  showDivider = true,
  onValueChange,
}: ToggleRowProps) {
  return (
    <View style={[styles.toggleRow, showDivider && styles.rowDivider]}>
      <View style={styles.toggleTextWrap}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowDesc}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: COLORS.border, true: COLORS.accent }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

export default function PrivacySettingsScreen() {
  const { profile, refreshProfile } = useProfile();
  const storePhotoVisibility = useOnboardingStore((s) => s.photoVisibility);
  const setPhotoVisibility = useOnboardingStore((s) => s.setPhotoVisibility);

  const [form, setForm] = useState<PrivacyFormState>(() =>
    readPrivacyState(profile, storePhotoVisibility)
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!dirty && !saving) {
        void refreshProfile();
      }
    }, [dirty, saving, refreshProfile])
  );

  useEffect(() => {
    if (!dirty && !saving) {
      setForm(readPrivacyState(profile, storePhotoVisibility));
    }
  }, [profile, storePhotoVisibility, dirty, saving]);

  const patch = (next: Partial<PrivacyFormState>) => {
    setDirty(true);
    if (saveError) setSaveError(null);
    setForm((prev) => ({ ...prev, ...next }));
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);

    const existing =
      profile?.privacyPrefs && typeof profile.privacyPrefs === "object"
        ? (profile.privacyPrefs as Record<string, unknown>)
        : {};

    try {
      await profileService.updatePrivacy({
        ...existing,
        ...form,
      });
      setPhotoVisibility(form.photoVisibility);
      setDirty(false);
      await refreshProfile().catch(() => {});
      handleBack();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save privacy settings."
      );
    } finally {
      setSaving(false);
    }
  };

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
        <Text style={styles.title}>Privacy Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.noticeBox}>
          <Ionicons
            name="shield-outline"
            size={18}
            color={COLORS.accent}
            style={styles.noticeIcon}
          />
          <Text style={styles.noticeText}>
            Your mobile number, email address, and ID documents are never shown
            publicly. Contact details are exchanged only when a connect request
            is accepted.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Photo Visibility</Text>
        <View
          style={styles.radioGroup}
          accessibilityRole="radiogroup"
          accessibilityLabel="Photo Visibility"
        >
          {VISIBILITY_OPTIONS.map((option) => {
            const selected = form.photoVisibility === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => patch({ photoVisibility: option.value })}
                disabled={saving}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [
                  styles.radioCard,
                  selected ? styles.radioCardSelected : styles.radioCardDefault,
                  pressed && styles.pressed,
                ]}
              >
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
                <View style={styles.radioTextWrap}>
                  <Text style={styles.rowLabel}>{option.label}</Text>
                  <Text style={styles.rowDesc}>{option.description}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Profile Details</Text>
        <View style={styles.card}>
          <ToggleRow
            label="Show Annual Income"
            description="Display your income range on your profile."
            value={form.showIncome}
            disabled={saving}
            onValueChange={(showIncome) => patch({ showIncome })}
          />
          <ToggleRow
            label="Show Horoscope Details"
            description="Allow matches to view Nakshatra, Rashi, and compatibility info."
            value={form.showHoroscope}
            disabled={saving}
            onValueChange={(showHoroscope) => patch({ showHoroscope })}
          />
          <ToggleRow
            label="Show Family Background"
            description="Display parent, sibling, and native-place information."
            value={form.showFamilyDetails}
            disabled={saving}
            showDivider={false}
            onValueChange={(showFamilyDetails) => patch({ showFamilyDetails })}
          />
        </View>

        <Text style={styles.sectionTitle}>Discovery</Text>
        <View style={styles.card}>
          <ToggleRow
            label="Pause Profile (Hide from Search)"
            description="Temporarily hide your profile from Discover and Search results."
            value={form.hideFromSearch}
            disabled={saving}
            showDivider={false}
            onValueChange={(hideFromSearch) => patch({ hideFromSearch })}
          />
        </View>

        <Text style={styles.sectionTitle}>Safety &amp; Account</Text>
        <View style={styles.card}>
          <Pressable
            onPress={() => router.push("/settings/blocked-users")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.linkRow,
              styles.rowDivider,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.linkIconCircle}>
              <Ionicons
                name="ban-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            </View>
            <Text style={styles.linkLabel}>Blocked Users</Text>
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
      </ScrollView>

      {saveError ? (
        <View style={styles.errorBar}>
          <Text style={styles.errorText} accessibilityRole="alert">
            {saveError}
          </Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <Pressable
          onPress={() => {
            void handleSave();
          }}
          disabled={saving}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.saveBtn,
            saving && styles.saveBtnDisabled,
            !saving && pressed && styles.pressed,
          ]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.saveBtnText}>Save</Text>
          )}
        </Pressable>
      </View>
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
  noticeIcon: {
    marginTop: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  radioGroup: {
    gap: 10,
  },
  radioCard: {
    flexDirection: "row",
    alignItems: "flex-start",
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
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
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
  radioTextWrap: {
    flex: 1,
    gap: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  toggleTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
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
  rowPressed: {
    backgroundColor: COLORS.noticeBg,
  },
  errorBar: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    backgroundColor: COLORS.noticeBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.noticeBorder,
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingTop: 12,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  saveBtn: {
    height: 50,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});