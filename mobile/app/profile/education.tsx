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
import { router } from "expo-router";
import { WheelSelectField } from "../../src/components/forms/WheelPicker";
import { FormInput } from "../../src/components/ui/Input";
import {
  EDUCATION_OPTIONS,
  INCOME_OPTIONS,
  OCCUPATION_OPTIONS,
} from "../../src/constants/options";
import { COLORS, SPACING } from "../../src/constants/theme";
import {
  type EducationData,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

export default function EditEducationScreen() {
  const education = useOnboardingStore((state) => state.education);
  const updateEducation = useOnboardingStore((state) => state.updateEducation);

  const [draft, setDraft] = useState<EducationData>({ ...education });

  const patch = (next: Partial<EducationData>) =>
    setDraft((prev) => ({ ...prev, ...next }));

  const handleSave = () => {
    // TODO: PATCH /api/profile/education
    updateEducation(draft);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Education &amp; Profession</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <WheelSelectField
            label="Highest Education"
            pickerTitle="Highest Education"
            placeholder="Select Highest Education"
            value={draft.highestEducation}
            options={EDUCATION_OPTIONS}
            onSelect={(highestEducation) => patch({ highestEducation })}
          />

          <FormInput
            label="College / University"
            placeholder="e.g. Pune University"
            value={draft.college}
            onChangeText={(college) => patch({ college })}
          />

          <WheelSelectField
            label="Occupation"
            pickerTitle="Occupation"
            placeholder="Select Occupation"
            value={draft.occupation}
            options={OCCUPATION_OPTIONS}
            onSelect={(occupation) => patch({ occupation })}
          />

          <FormInput
            label="Designation / Role"
            placeholder="e.g. Software Developer"
            value={draft.designation}
            onChangeText={(designation) => patch({ designation })}
          />

          <FormInput
            label="Company / Organisation"
            placeholder="e.g. TCS, Pune"
            value={draft.company}
            onChangeText={(company) => patch({ company })}
          />

          <FormInput
            label="Working in City/Country"
            placeholder="e.g. Pune, India"
            value={draft.workingCity}
            onChangeText={(workingCity) => patch({ workingCity })}
          />

          <WheelSelectField
            label="Annual Income (approx.)"
            pickerTitle="Annual Income (approx.)"
            placeholder="Select Annual Income (approx.)"
            value={draft.annualIncome}
            options={INCOME_OPTIONS}
            onSelect={(annualIncome) => patch({ annualIncome })}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <Pressable
          onPress={handleSave}
          accessibilityRole="button"
          style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}
        >
          <Text style={styles.saveBtnText}>Save</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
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
  saveBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: { opacity: 0.85 },
});