import { type ComponentRef, type ReactNode, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  StepFooter,
  StepHeader,
} from "../../src/components/forms/StepProgress";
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
  getProfileCopy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type EducationErrors = Partial<Record<keyof EducationData, string>>;

function WheelFieldWithError({
  error,
  children,
}: {
  error?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.fullWidth}>
      <View style={styles.wheelRow}>{children}</View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export default function EducationCareerScreen() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const relation = useOnboardingStore((state) => state.relation);
  const education = useOnboardingStore((state) => state.education);
  const updateEducation = useOnboardingStore((state) => state.updateEducation);
  const saving = useOnboardingStore((state) => state.saving);
  const syncToBackend = useOnboardingStore((state) => state.syncToBackend);

  const [errors, setErrors] = useState<EducationErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const copy = getProfileCopy(managedBy, relation);

  const clearErrors = (...keys: (keyof EducationData)[]) => {
    setSaveError(null);
    setErrors((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const key of keys) {
        if (next[key]) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  };

  const validate = (): boolean => {
    const next: EducationErrors = {};

    if (!education.highestEducation.trim()) {
      next.highestEducation = "Highest Education is required.";
    }
    if (!education.college.trim()) {
      next.college = "College / University is required.";
    }
    if (!education.occupation.trim()) {
      next.occupation = "Occupation is required.";
    }
    if (!education.designation.trim()) {
      next.designation = "Designation / Role is required.";
    }
    if (!education.company.trim()) {
      next.company = "Company / Organisation is required.";
    }
    if (!education.workingCity.trim()) {
      next.workingCity = "Working in City is required.";
    }
    if (!education.annualIncome.trim()) {
      next.annualIncome = "Annual Income is required.";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return false;
    }
    return true;
  };

  const handleContinue = async () => {
    if (saving || !validate()) return;
    setSaveError(null);
    try {
      await syncToBackend();
      router.push("/(onboarding)/photos");
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Failed to save education and career details."
      );
    }
  };

  const handleSkip = () => {
    if (saving) return;
    setErrors({});
    setSaveError(null);
    router.push("/(onboarding)/photos");
  };

  const hasErrors = Object.values(errors).some(Boolean);
  const summaryMessage = saving
    ? "Saving..."
    : saveError || (hasErrors ? "Please fill in all required fields marked with *." : null);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StepHeader step={5} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>{copy.educationTitle}</Text>

          <WheelFieldWithError error={errors.highestEducation}>
            <WheelSelectField
              label="Highest Education"
              pickerTitle="Highest Education"
              required
              placeholder="Select Highest Education"
              value={education.highestEducation}
              options={EDUCATION_OPTIONS}
              onSelect={(highestEducation) => {
                updateEducation({ highestEducation });
                clearErrors("highestEducation");
              }}
            />
          </WheelFieldWithError>

          <FormInput
            label="College / University"
            required
            placeholder="e.g. Pune University"
            value={education.college}
            error={errors.college}
            onChangeText={(college) => {
              updateEducation({ college });
              clearErrors("college");
            }}
          />

          <WheelFieldWithError error={errors.occupation}>
            <WheelSelectField
              label="Occupation"
              pickerTitle="Occupation"
              required
              placeholder="Select Occupation"
              value={education.occupation}
              options={OCCUPATION_OPTIONS}
              onSelect={(occupation) => {
                updateEducation({ occupation });
                clearErrors("occupation");
              }}
            />
          </WheelFieldWithError>

          <FormInput
            label="Designation / Role"
            required
            placeholder="e.g. Software Developer"
            value={education.designation}
            error={errors.designation}
            onChangeText={(designation) => {
              updateEducation({ designation });
              clearErrors("designation");
            }}
          />

          <FormInput
            label="Company / Organisation"
            required
            placeholder="e.g. TCS, Pune"
            value={education.company}
            error={errors.company}
            onChangeText={(company) => {
              updateEducation({ company });
              clearErrors("company");
            }}
          />

          <FormInput
            label="Working in City"
            required
            placeholder="e.g. Pune"
            value={education.workingCity}
            error={errors.workingCity}
            onChangeText={(workingCity) => {
              updateEducation({ workingCity });
              clearErrors("workingCity");
            }}
          />

          <WheelFieldWithError error={errors.annualIncome}>
            <WheelSelectField
              label="Annual Income (approx.)"
              pickerTitle="Annual Income (approx.)"
              required
              placeholder="Select Annual Income (approx.)"
              value={education.annualIncome}
              options={INCOME_OPTIONS}
              onSelect={(annualIncome) => {
                updateEducation({ annualIncome });
                clearErrors("annualIncome");
              }}
            />
          </WheelFieldWithError>
        </ScrollView>
      </KeyboardAvoidingView>

      {summaryMessage ? (
        <View style={styles.summaryBar}>
          <Text style={[styles.summaryText, saving && styles.savingText]}>
            {summaryMessage}
          </Text>
        </View>
      ) : null}

      <StepFooter
        onPrimaryPress={() => {
          void handleContinue();
        }}
        secondaryLabel="I will fill this later"
        secondaryVariant="button"
        onSecondaryPress={handleSkip}
      />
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
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    gap: 14,
  },
  title: {
    fontSize: 26,
    lineHeight: 33,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  fullWidth: {
    width: "100%",
  },
  wheelRow: {
    flexDirection: "row",
  },
  errorText: {
    fontSize: 11.5,
    color: COLORS.error,
    marginTop: 4,
  },
  summaryBar: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
    backgroundColor: COLORS.noticeBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.noticeBorder,
  },
  summaryText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
    textAlign: "center",
  },
  savingText: {
    color: COLORS.textPrimary,
  },
});