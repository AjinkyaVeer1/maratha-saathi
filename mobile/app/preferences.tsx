import { useState } from "react";
import {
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
import { formatHeightDots, useMatchStore } from "../src/store/matchStore";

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

export default function PartnerPreferencesScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const savedPrefs = useMatchStore((state) => state.preferences);
  const preferencesSet = useMatchStore((state) => state.preferencesSet);
  const savePreferences = useMatchStore((state) => state.savePreferences);

  const isEditMode = params.mode === "edit" || preferencesSet;

  const [scrollEnabled, setScrollEnabled] = useState(true);

  const [ageRange, setAgeRange] = useState<[number, number]>(
    savedPrefs.ageRange
  );
  const [heightRange, setHeightRange] = useState<[number, number]>(
    savedPrefs.heightRange
  );
  const [diet, setDiet] = useState(savedPrefs.diet);
  const [maritalStatus, setMaritalStatus] = useState(savedPrefs.maritalStatus);
  const [subCaste, setSubCaste] = useState(savedPrefs.subCaste);
  const [manglik, setManglik] = useState(savedPrefs.manglik);
  const [preferredCity, setPreferredCity] = useState(savedPrefs.preferredCity);
  const [preferredCountry, setPreferredCountry] = useState(
    savedPrefs.preferredCountry
  );
  const [education, setEducation] = useState(savedPrefs.education);
  const [earning, setEarning] = useState(savedPrefs.earning);

  const handleSave = () => {
    savePreferences({
      ageRange,
      heightRange,
      diet,
      maritalStatus,
      subCaste,
      manglik,
      preferredCity,
      preferredCountry,
      education,
      earning,
    });
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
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
            onChange={(low, high) => setAgeRange([low, high])}
            onSlidingChange={(sliding) => setScrollEnabled(!sliding)}
          />

          <RangeSlider
            label="Height Range (Feet)"
            min={54}
            max={84}
            low={heightRange[0]}
            high={heightRange[1]}
            onChange={(low, high) => setHeightRange([low, high])}
            formatValue={formatHeightDots}
            onSlidingChange={(sliding) => setScrollEnabled(!sliding)}
          />

          <ChipGroup
            label="Diet"
            options={FILTER_DIET_OPTIONS}
            value={diet}
            onSelect={setDiet}
          />

          <ChipGroup
            label="Marital Status"
            options={FILTER_MARITAL_OPTIONS}
            value={maritalStatus}
            onSelect={setMaritalStatus}
          />

          <DropdownPicker
            label="Sub Caste"
            placeholder="Select Sub Caste"
            value={subCaste}
            options={SUB_CASTE_OPTIONS}
            onSelect={setSubCaste}
          />

          <ChipGroup
            label="Manglik"
            options={MANGLIK_OPTIONS}
            value={manglik}
            onSelect={setManglik}
          />

          <FormInput
            label="Preferred City"
            placeholder="Enter City"
            value={preferredCity}
            onChangeText={setPreferredCity}
          />

          <FormInput
            label="Preferred Country"
            placeholder="Enter Country"
            value={preferredCountry}
            onChangeText={setPreferredCountry}
          />

          <FormInput
            label="Education"
            placeholder="Enter Education"
            value={education}
            onChangeText={setEducation}
          />

          <DropdownPicker
            label="Earning"
            placeholder="Select Earning"
            value={earning}
            options={FILTER_EARNING_OPTIONS}
            onSelect={setEarning}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <Pressable
          onPress={handleSave}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryBtnText}>
            {isEditMode ? "Save" : "Save Preference"}
          </Text>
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
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});