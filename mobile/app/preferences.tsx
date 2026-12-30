import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { DropdownPicker } from "../src/components/forms/DropdownPicker";
import { FormInput } from "../src/components/ui/Input";
import { RangeSlider } from "../src/components/ui/RangeSlider";
import {
  FILTER_DIET_OPTIONS,
  FILTER_EARNING_OPTIONS,
  FILTER_MARITAL_OPTIONS,
  MANGLIK_OPTIONS,
  SUB_CASTE_OPTIONS,
} from "../src/constants/options";
import { COLORS, RADIUS, SPACING } from "../src/constants/theme";
import { useProfile } from "../src/context/ProfileContext";
import { profileService } from "../src/services/profile.service";
import {
  formatHeightDots,
  type PartnerPreferences,
  useMatchStore,
} from "../src/store/matchStore";

interface ChipGroupProps {
  label: string;
  options: readonly string[];
  value: string;
  onSelect: (next: string) => void;
}

function ChipGroup({ label, options, value, onSelect }: ChipGroupProps) {
  return (
    <View style={styles.chipSection}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chipsWrap}>
        {options.map((opt) => {
          const active = value === opt;
          return (
            <Pressable
              key={opt}
              onPress={() => onSelect(opt)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {opt}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function readRange(
  raw: unknown,
  fallback: [number, number]
): [number, number] {
  if (
    Array.isArray(raw) &&
    raw.length === 2 &&
    typeof raw[0] === "number" &&
    typeof raw[1] === "number" &&
    Number.isFinite(raw[0]) &&
    Number.isFinite(raw[1])
  ) {
    return [raw[0], raw[1]];
  }
  return fallback;
}

function extractServerPrefs(
  profile: Record<string, unknown> | null,
  fallback: PartnerPreferences
): PartnerPreferences | null {
  const raw = profile?.preferences;
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (Object.keys(obj).length === 0) return null;

  return {
    ageRange: readRange(obj.ageRange, fallback.ageRange),
    heightRange: readRange(obj.heightRange, fallback.heightRange),
    diet: typeof obj.diet === "string" ? obj.diet : fallback.diet,
    maritalStatus:
      typeof obj.maritalStatus === "string"
        ? obj.maritalStatus
        : fallback.maritalStatus,
    subCaste:
      typeof obj.subCaste === "string" ? obj.subCaste : fallback.subCaste,
    manglik: typeof obj.manglik === "string" ? obj.manglik : fallback.manglik,
    preferredCity:
      typeof obj.preferredCity === "string"
        ? obj.preferredCity
        : fallback.preferredCity,
    preferredCountry:
      typeof obj.preferredCountry === "string"
        ? obj.preferredCountry
        : fallback.preferredCountry,
    education:
      typeof obj.education === "string" ? obj.education : fallback.education,
    earning: typeof obj.earning === "string" ? obj.earning : fallback.earning,
  };
}

export default function PartnerPreferencesScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const { profile, refreshProfile } = useProfile();

  const savedPrefs = useMatchStore((state) => state.preferences);
  const preferencesSet = useMatchStore((state) => state.preferencesSet);

  const serverPrefs = extractServerPrefs(profile, savedPrefs);
  const initialPrefs = preferencesSet
    ? savedPrefs
    : (serverPrefs ?? savedPrefs);
  const isEditMode =
    params.mode === "edit" || preferencesSet || Boolean(serverPrefs);

  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [hydratedServer, setHydratedServer] = useState(
    Boolean(preferencesSet || serverPrefs)
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [ageRange, setAgeRange] = useState<[number, number]>(
    initialPrefs.ageRange
  );
  const [heightRange, setHeightRange] = useState<[number, number]>(
    initialPrefs.heightRange
  );
  const [diet, setDiet] = useState(initialPrefs.diet);
  const [maritalStatus, setMaritalStatus] = useState(
    initialPrefs.maritalStatus
  );
  const [subCaste, setSubCaste] = useState(initialPrefs.subCaste);
  const [manglik, setManglik] = useState(initialPrefs.manglik);
  const [preferredCity, setPreferredCity] = useState(
    initialPrefs.preferredCity
  );
  const [preferredCountry, setPreferredCountry] = useState(
    initialPrefs.preferredCountry
  );
  const [education, setEducation] = useState(initialPrefs.education);
  const [earning, setEarning] = useState(initialPrefs.earning);

  useEffect(() => {
    if (dirty || hydratedServer || !serverPrefs) return;
    setAgeRange(serverPrefs.ageRange);
    setHeightRange(serverPrefs.heightRange);
    setDiet(serverPrefs.diet);
    setMaritalStatus(serverPrefs.maritalStatus);
    setSubCaste(serverPrefs.subCaste);
    setManglik(serverPrefs.manglik);
    setPreferredCity(serverPrefs.preferredCity);
    setPreferredCountry(serverPrefs.preferredCountry);
    setEducation(serverPrefs.education);
    setEarning(serverPrefs.earning);
    setHydratedServer(true);
    useMatchStore.setState({
      preferences: serverPrefs,
      preferencesSet: true,
    });
  }, [dirty, hydratedServer, serverPrefs]);

  const markDirty = () => {
    if (!dirty) setDirty(true);
    if (saveError) setSaveError(null);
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

    const nextPrefs: PartnerPreferences = {
      ageRange,
      heightRange,
      diet,
      maritalStatus,
      subCaste,
      manglik,
      preferredCity: preferredCity.trim(),
      preferredCountry: preferredCountry.trim(),
      education: education.trim(),
      earning,
    };

    setSaving(true);
    setSaveError(null);
    try {
      await profileService.updatePreferences(
        nextPrefs as unknown as Record<string, unknown>
      );
      useMatchStore.setState({
        preferences: nextPrefs,
        preferencesSet: true,
      });
      await refreshProfile().catch(() => {});
      handleBack();
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Could not save partner preferences."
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
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.title}>
          {isEditMode ? "Partner Preferences" : "Set Partner Preferences"}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          scrollEnabled={scrollEnabled}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <RangeSlider
            label="Age Range (Years)"
            min={18}
            max={50}
            low={ageRange[0]}
            high={ageRange[1]}
            onChange={(low, high) => {
              markDirty();
              setAgeRange([low, high]);
            }}
            onSlidingChange={(sliding) => setScrollEnabled(!sliding)}
          />

          <RangeSlider
            label="Height Range (Feet)"
            min={54}
            max={84}
            low={heightRange[0]}
            high={heightRange[1]}
            onChange={(low, high) => {
              markDirty();
              setHeightRange([low, high]);
            }}
            formatValue={formatHeightDots}
            onSlidingChange={(sliding) => setScrollEnabled(!sliding)}
          />

          <ChipGroup
            label="Diet"
            options={FILTER_DIET_OPTIONS}
            value={diet}
            onSelect={(val) => {
              markDirty();
              setDiet(val);
            }}
          />

          <ChipGroup
            label="Marital Status"
            options={FILTER_MARITAL_OPTIONS}
            value={maritalStatus}
            onSelect={(val) => {
              markDirty();
              setMaritalStatus(val);
            }}
          />

          <DropdownPicker
            label="Sub Caste"
            placeholder="Select Sub Caste"
            value={subCaste}
            options={SUB_CASTE_OPTIONS}
            onSelect={(val) => {
              markDirty();
              setSubCaste(val);
            }}
          />

          <ChipGroup
            label="Manglik"
            options={MANGLIK_OPTIONS}
            value={manglik}
            onSelect={(val) => {
              markDirty();
              setManglik(val);
            }}
          />

          <FormInput
            label="Preferred City"
            placeholder="Enter City"
            value={preferredCity}
            onChangeText={(val) => {
              markDirty();
              setPreferredCity(val);
            }}
          />

          <FormInput
            label="Preferred Country"
            placeholder="Enter Country"
            value={preferredCountry}
            onChangeText={(val) => {
              markDirty();
              setPreferredCountry(val);
            }}
          />

          <FormInput
            label="Education"
            placeholder="Enter Education"
            value={education}
            onChangeText={(val) => {
              markDirty();
              setEducation(val);
            }}
          />

          <DropdownPicker
            label="Earning"
            placeholder="Select Earning"
            value={earning}
            options={FILTER_EARNING_OPTIONS}
            onSelect={(val) => {
              markDirty();
              setEarning(val);
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>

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
            styles.primaryBtn,
            saving && styles.primaryBtnDisabled,
            !saving && pressed && styles.pressed,
          ]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {isEditMode ? "Save" : "Save Preference"}
            </Text>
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
  flex: {
    flex: 1,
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
    gap: 14,
  },
  chipSection: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "500",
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
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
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
  primaryBtn: {
    height: 50,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});