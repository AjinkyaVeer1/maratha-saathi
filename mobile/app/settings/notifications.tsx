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

interface NotificationFormState {
  newRequests: boolean;
  requestAccepted: boolean;
  matchAlerts: boolean;
  verificationUpdates: boolean;
  planAndOffers: boolean;
  pushEnabled: boolean;
  smsAlerts: boolean;
}

function readBoolean(raw: unknown, fallback: boolean): boolean {
  return typeof raw === "boolean" ? raw : fallback;
}

function readNotificationState(
  profile: Record<string, unknown> | null
): NotificationFormState {
  const obj =
    profile?.notificationPrefs && typeof profile.notificationPrefs === "object"
      ? (profile.notificationPrefs as Record<string, unknown>)
      : {};

  return {
    newRequests: readBoolean(obj.newRequests, true),
    requestAccepted: readBoolean(obj.requestAccepted, true),
    matchAlerts: readBoolean(obj.matchAlerts, true),
    verificationUpdates: readBoolean(obj.verificationUpdates, true),
    planAndOffers: readBoolean(obj.planAndOffers, true),
    pushEnabled: readBoolean(obj.pushEnabled, true),
    smsAlerts: readBoolean(obj.smsAlerts, true),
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

export default function NotificationSettingsScreen() {
  const { profile, refreshProfile } = useProfile();

  const [form, setForm] = useState<NotificationFormState>(() =>
    readNotificationState(profile)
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
      setForm(readNotificationState(profile));
    }
  }, [profile, dirty, saving]);

  const patch = (next: Partial<NotificationFormState>) => {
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
      profile?.notificationPrefs && typeof profile.notificationPrefs === "object"
        ? (profile.notificationPrefs as Record<string, unknown>)
        : {};

    try {
      await profileService.updateNotificationPrefs({
        ...existing,
        ...form,
      });
      setDirty(false);
      await refreshProfile().catch(() => {});
      handleBack();
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Could not save notification preferences."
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
        <Text style={styles.title}>Notification Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>Activity Alerts</Text>
        <View style={styles.card}>
          <ToggleRow
            label="New Connect Requests"
            description="Notify when a member sends you a connect request."
            value={form.newRequests}
            disabled={saving}
            onValueChange={(newRequests) => patch({ newRequests })}
          />
          <ToggleRow
            label="Accepted Requests &amp; Contacts"
            description="Notify when your request is accepted and contact info is shared."
            value={form.requestAccepted}
            disabled={saving}
            onValueChange={(requestAccepted) => patch({ requestAccepted })}
          />
          <ToggleRow
            label="Match Alerts"
            description="Get updates about new profiles matching your preferences."
            value={form.matchAlerts}
            disabled={saving}
            showDivider={false}
            onValueChange={(matchAlerts) => patch({ matchAlerts })}
          />
        </View>

        <Text style={styles.sectionTitle}>Account &amp; Plans</Text>
        <View style={styles.card}>
          <ToggleRow
            label="ID Verification Updates"
            description="Alerts when your ID is approved or needs re-upload."
            value={form.verificationUpdates}
            disabled={saving}
            onValueChange={(verificationUpdates) =>
              patch({ verificationUpdates })
            }
          />
          <ToggleRow
            label="Membership Reminders &amp; Offers"
            description="Renewal reminders, plan expiry alerts, and coupon offers."
            value={form.planAndOffers}
            disabled={saving}
            showDivider={false}
            onValueChange={(planAndOffers) => patch({ planAndOffers })}
          />
        </View>

        <Text style={styles.sectionTitle}>Delivery Channels</Text>
        <View style={styles.card}>
          <ToggleRow
            label="Push Notifications"
            description="Show alerts on your device notification bar."
            value={form.pushEnabled}
            disabled={saving}
            onValueChange={(pushEnabled) => patch({ pushEnabled })}
          />
          <ToggleRow
            label="SMS &amp; WhatsApp Updates"
            description="Receive important match and account updates on your phone."
            value={form.smsAlerts}
            disabled={saving}
            showDivider={false}
            onValueChange={(smsAlerts) => patch({ smsAlerts })}
          />
        </View>

        <Text style={styles.footnote}>
          OTP verification messages and critical security notices are still sent
          even if promotional alerts are turned off.
        </Text>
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
  footnote: {
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.textSecondary,
    paddingHorizontal: 4,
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