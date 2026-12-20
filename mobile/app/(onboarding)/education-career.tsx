import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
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
  getProfileCopy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

export default function EducationCareerScreen() {
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const relation = useOnboardingStore((state) => state.relation);
  const education = useOnboardingStore((state) => state.education);
  const updateEducation = useOnboardingStore((state) => state.updateEducation);

  const copy = getProfileCopy(managedBy, relation);

  const goNext = () => router.push("/(onboarding)/photos");

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StepHeader step={5} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>{copy.educationTitle}</Text>

          <WheelSelectField
            label="Highest Education"
            pickerTitle="Highest Education"
            required
            placeholder="Select Highest Education"
            value={education.highestEducation}
            options={EDUCATION_OPTIONS}
            onSelect={(highestEducation) =>
              updateEducation({ highestEducation })
            }
          />

          <FormInput
            label="College / University"
            required
            placeholder="e.g. Pune University"
            value={education.college}
            onChangeText={(college) => updateEducation({ college })}
          />

          <WheelSelectField
            label="Occupation"
            pickerTitle="Occupation"
            required
            placeholder="Select Occupation"
            value={education.occupation}
            options={OCCUPATION_OPTIONS}
            onSelect={(occupation) => updateEducation({ occupation })}
          />

          <FormInput
            label="Designation / Role"
            required
            placeholder="e.g. Software Developer"
            value={education.designation}
            onChangeText={(designation) => updateEducation({ designation })}
          />

          <FormInput
            label="Company / Organisation"
            required
            placeholder="e.g. TCS, Pune"
            value={education.company}
            onChangeText={(company) => updateEducation({ company })}
          />

          <FormInput
            label="Working in City"
            required
            placeholder="e.g. Pune"
            value={education.workingCity}
            onChangeText={(workingCity) => updateEducation({ workingCity })}
          />

          <WheelSelectField
            label="Annual Income (approx.)"
            pickerTitle="Annual Income (approx.)"
            required
            placeholder="Select Annual Income (approx.)"
            value={education.annualIncome}
            options={INCOME_OPTIONS}
            onSelect={(annualIncome) => updateEducation({ annualIncome })}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <StepFooter
        onPrimaryPress={goNext}
        secondaryLabel="I will fill this later"
        secondaryVariant="button"
        onSecondaryPress={goNext}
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
});