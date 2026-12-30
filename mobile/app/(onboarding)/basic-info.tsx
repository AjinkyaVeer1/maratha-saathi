import { type ComponentRef, type ReactNode, useRef, useState } from "react";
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
import {
  DatePickerModal,
  TimePickerModal,
} from "../../src/components/forms/DatePicker";
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
import {
  StepFooter,
  StepHeader,
} from "../../src/components/forms/StepProgress";
import { WheelSelectField } from "../../src/components/forms/WheelPicker";
import { FormInput } from "../../src/components/ui/Input";
import {
  BLOOD_GROUP_OPTIONS,
  COMPLEXION_OPTIONS,
  DIET_OPTIONS,
  GENDER_OPTIONS,
  HEIGHT_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  PLACE_OPTIONS,
  SUB_CASTE_OPTIONS,
  WEIGHT_OPTIONS,
  YES_NO_OPTIONS,
} from "../../src/constants/options";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import {
  type BasicInfoData,
  getProfileCopy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type BasicInfoErrors = Partial<Record<keyof BasicInfoData, string>>;

function validateDob(dob: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob.trim());
  if (!match) return "Please select Date of Birth.";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "Please select a valid Date of Birth.";
  }
  const today = new Date();
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  if (age < 18) {
    return "Age must be at least 18 years.";
  }
  return null;
}

function WheelFieldWithError({
  error,
  children,
}: {
  error?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.fieldCol}>
      <View style={styles.wheelRow}>{children}</View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export default function BasicInfoScreen() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const relation = useOnboardingStore((state) => state.relation);
  const basicInfo = useOnboardingStore((state) => state.basicInfo);
  const updateBasicInfo = useOnboardingStore((state) => state.updateBasicInfo);
  const saving = useOnboardingStore((state) => state.saving);
  const syncToBackend = useOnboardingStore((state) => state.syncToBackend);
  const { updateGender } = useProfile();

  const [dobOpen, setDobOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [errors, setErrors] = useState<BasicInfoErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  const copy = getProfileCopy(managedBy, relation);
  const disabilityIsYes = basicInfo.physicalDisability === "Yes";

  const clearErrors = (...keys: (keyof BasicInfoData)[]) => {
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
    const next: BasicInfoErrors = {};

    if (!basicInfo.fullName.trim()) {
      next.fullName = "Full Name is required.";
    }
    if (!basicInfo.email.trim()) {
      next.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(basicInfo.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!basicInfo.dob.trim()) {
      next.dob = "Date of Birth is required.";
    } else {
      const dobErr = validateDob(basicInfo.dob);
      if (dobErr) next.dob = dobErr;
    }
    if (!basicInfo.timeOfBirth.trim()) {
      next.timeOfBirth = "Time of Birth is required.";
    }
    if (!basicInfo.placeOfBirth.trim()) {
      next.placeOfBirth = "Place of Birth is required.";
    }
    if (!basicInfo.subCaste.trim()) {
      next.subCaste = "Sub Caste is required.";
    }
    if (!basicInfo.gender.trim()) {
      next.gender = "Required.";
    }
    if (!basicInfo.maritalStatus.trim()) {
      next.maritalStatus = "Required.";
    }
    if (!basicInfo.height.trim()) {
      next.height = "Required.";
    }
    if (!basicInfo.weight.trim()) {
      next.weight = "Required.";
    }
    if (!basicInfo.bloodGroup.trim()) {
      next.bloodGroup = "Required.";
    }
    if (!basicInfo.complexion.trim()) {
      next.complexion = "Required.";
    }
    if (!basicInfo.physicalDisability.trim()) {
      next.physicalDisability = "Required.";
    }
    if (
      basicInfo.physicalDisability === "Yes" &&
      !basicInfo.disabilityDetails.trim()
    ) {
      next.disabilityDetails = "Please specify details.";
    }
    if (!basicInfo.diet.trim()) {
      next.diet = "Required.";
    }
    if (!basicInfo.spectacles.trim()) {
      next.spectacles = "Required.";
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
    if (basicInfo.gender) {
      updateGender(basicInfo.gender);
    }

    setSaveError(null);
    try {
      await syncToBackend();
      router.push("/(onboarding)/address");
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save basic details."
      );
    }
  };

  const handleSkip = () => {
    if (saving) return;
    setErrors({});
    setSaveError(null);
    if (basicInfo.gender) {
      updateGender(basicInfo.gender);
    }
    router.push("/(onboarding)/address");
  };

  const hasErrors = Object.values(errors).some(Boolean);
  const summaryMessage = saving
    ? "Saving..."
    : saveError || (hasErrors ? "Please fill in all required fields marked with *." : null);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StepHeader step={2} showBack={false} />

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
          <Text style={styles.title}>{copy.basicDetailsTitle}</Text>

          <FormInput
            label="Full Name"
            required
            placeholder="Prathamesh Patil"
            value={basicInfo.fullName}
            error={errors.fullName}
            onChangeText={(fullName) => {
              updateBasicInfo({ fullName });
              clearErrors("fullName");
            }}
          />

          <FormInput
            label="Email"
            required
            placeholder="e.g. prathameshpatil@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={basicInfo.email}
            error={errors.email}
            onChangeText={(email) => {
              updateBasicInfo({ email });
              clearErrors("email");
            }}
          />

          <View style={styles.row}>
            <View style={styles.fieldCol}>
              <Text style={styles.label}>
                Date of Birth<Text style={styles.asterisk}>*</Text>
              </Text>
              <Pressable
                onPress={() => setDobOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Select Date of Birth"
                style={({ pressed }) => [
                  styles.pickerField,
                  Boolean(errors.dob) && styles.pickerFieldError,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.pickerText,
                    !basicInfo.dob && styles.placeholderText,
                  ]}
                >
                  {basicInfo.dob || "DD/MM/YYYY"}
                </Text>
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={COLORS.accent}
                />
              </Pressable>
              {errors.dob ? (
                <Text style={styles.errorText}>{errors.dob}</Text>
              ) : null}
            </View>

            <View style={styles.fieldCol}>
              <Text style={styles.label}>
                Time of Birth<Text style={styles.asterisk}>*</Text>
              </Text>
              <Pressable
                onPress={() => setTimeOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Select Time of Birth"
                style={({ pressed }) => [
                  styles.pickerField,
                  Boolean(errors.timeOfBirth) && styles.pickerFieldError,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.pickerText,
                    !basicInfo.timeOfBirth && styles.placeholderText,
                  ]}
                >
                  {basicInfo.timeOfBirth || "HH:MM AM"}
                </Text>
                <Ionicons
                  name="alarm-outline"
                  size={18}
                  color={COLORS.accent}
                />
              </Pressable>
              {errors.timeOfBirth ? (
                <Text style={styles.errorText}>{errors.timeOfBirth}</Text>
              ) : null}
            </View>
          </View>

          <DropdownPicker
            label="Place of Birth"
            required
            placeholder="Select Place"
            searchable
            searchPlaceholder="Search Place"
            value={basicInfo.placeOfBirth}
            options={PLACE_OPTIONS}
            error={errors.placeOfBirth}
            onSelect={(placeOfBirth) => {
              updateBasicInfo({ placeOfBirth });
              clearErrors("placeOfBirth");
            }}
          />

          <DropdownPicker
            label="Sub Caste"
            required
            placeholder="Select Sub Caste"
            value={basicInfo.subCaste}
            options={SUB_CASTE_OPTIONS}
            error={errors.subCaste}
            onSelect={(subCaste) => {
              updateBasicInfo({ subCaste });
              clearErrors("subCaste");
            }}
            maxListHeight={360}
          />

          <View style={styles.row}>
            <WheelFieldWithError error={errors.gender}>
              <WheelSelectField
                label="Gender"
                pickerTitle="Select Gender"
                required
                placeholder="Select"
                value={basicInfo.gender}
                options={GENDER_OPTIONS}
                onSelect={(gender) => {
                  updateBasicInfo({ gender });
                  updateGender(gender);
                  clearErrors("gender");
                }}
              />
            </WheelFieldWithError>
            <WheelFieldWithError error={errors.maritalStatus}>
              <WheelSelectField
                label="Marital Status"
                pickerTitle="Select Marital Status"
                required
                placeholder="Select"
                value={basicInfo.maritalStatus}
                options={MARITAL_STATUS_OPTIONS}
                onSelect={(maritalStatus) => {
                  updateBasicInfo({ maritalStatus });
                  clearErrors("maritalStatus");
                }}
              />
            </WheelFieldWithError>
          </View>

          <View style={styles.row}>
            <WheelFieldWithError error={errors.height}>
              <WheelSelectField
                label="Height"
                pickerTitle="Select Height"
                required
                placeholder="Select"
                value={basicInfo.height}
                options={HEIGHT_OPTIONS}
                onSelect={(height) => {
                  updateBasicInfo({ height });
                  clearErrors("height");
                }}
              />
            </WheelFieldWithError>
            <WheelFieldWithError error={errors.weight}>
              <WheelSelectField
                label="Weight"
                pickerTitle="Select Weight"
                required
                placeholder="Select"
                value={basicInfo.weight}
                options={WEIGHT_OPTIONS}
                onSelect={(weight) => {
                  updateBasicInfo({ weight });
                  clearErrors("weight");
                }}
              />
            </WheelFieldWithError>
          </View>

          <View style={styles.row}>
            <WheelFieldWithError error={errors.bloodGroup}>
              <WheelSelectField
                label="Blood Group"
                pickerTitle="Select Blood Group"
                required
                placeholder="Select"
                value={basicInfo.bloodGroup}
                options={BLOOD_GROUP_OPTIONS}
                onSelect={(bloodGroup) => {
                  updateBasicInfo({ bloodGroup });
                  clearErrors("bloodGroup");
                }}
              />
            </WheelFieldWithError>
            <WheelFieldWithError error={errors.complexion}>
              <WheelSelectField
                label="Complexion"
                pickerTitle="Select Skin Complexion"
                required
                placeholder="Select"
                value={basicInfo.complexion}
                options={COMPLEXION_OPTIONS}
                onSelect={(complexion) => {
                  updateBasicInfo({ complexion });
                  clearErrors("complexion");
                }}
              />
            </WheelFieldWithError>
          </View>

          <View style={styles.row}>
            <WheelFieldWithError error={errors.physicalDisability}>
              <WheelSelectField
                label="Physical Disability"
                pickerTitle="Select Physical Disability"
                required
                placeholder="Select"
                value={basicInfo.physicalDisability}
                options={YES_NO_OPTIONS}
                onSelect={(physicalDisability) => {
                  updateBasicInfo({
                    physicalDisability,
                    disabilityDetails:
                      physicalDisability === "No"
                        ? ""
                        : basicInfo.disabilityDetails,
                  });
                  clearErrors("physicalDisability", "disabilityDetails");
                }}
              />
            </WheelFieldWithError>
            <FormInput
              label="If Yes, Please Specify"
              required={disabilityIsYes}
              placeholder="Please Specify"
              editable={disabilityIsYes}
              value={basicInfo.disabilityDetails}
              error={errors.disabilityDetails}
              onChangeText={(disabilityDetails) => {
                updateBasicInfo({ disabilityDetails });
                clearErrors("disabilityDetails");
              }}
            />
          </View>

          <View style={styles.row}>
            <WheelFieldWithError error={errors.diet}>
              <WheelSelectField
                label="Diet"
                pickerTitle="Select Diet"
                required
                placeholder="Select"
                value={basicInfo.diet}
                options={DIET_OPTIONS}
                onSelect={(diet) => {
                  updateBasicInfo({ diet });
                  clearErrors("diet");
                }}
              />
            </WheelFieldWithError>
            <WheelFieldWithError error={errors.spectacles}>
              <WheelSelectField
                label="Spectacles"
                pickerTitle="Spectacles"
                required
                placeholder="Select"
                value={basicInfo.spectacles}
                options={YES_NO_OPTIONS}
                onSelect={(spectacles) => {
                  updateBasicInfo({ spectacles });
                  clearErrors("spectacles");
                }}
              />
            </WheelFieldWithError>
          </View>

          <FormInput
            label="About Yourself"
            placeholder={copy.aboutPlaceholder}
            multiline
            value={basicInfo.about}
            onChangeText={(about) => {
              updateBasicInfo({ about });
              if (saveError) setSaveError(null);
            }}
          />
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

      <DatePickerModal
        visible={dobOpen}
        value={basicInfo.dob}
        onClose={() => setDobOpen(false)}
        onConfirm={(dob) => {
          updateBasicInfo({ dob });
          clearErrors("dob");
        }}
        defaultYear={1998}
        maxYear={new Date().getFullYear()}
      />

      <TimePickerModal
        visible={timeOpen}
        value={basicInfo.timeOfBirth}
        onClose={() => setTimeOpen(false)}
        onConfirm={(timeOfBirth) => {
          updateBasicInfo({ timeOfBirth });
          clearErrors("timeOfBirth");
        }}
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
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  fieldCol: {
    flex: 1,
    minWidth: 0,
  },
  wheelRow: {
    flexDirection: "row",
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  asterisk: {
    color: COLORS.error,
  },
  pickerField: {
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    gap: 6,
  },
  pickerFieldError: {
    borderColor: COLORS.error,
  },
  pickerText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  placeholderText: {
    color: COLORS.placeholder,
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
  pressed: {
    opacity: 0.85,
  },
});