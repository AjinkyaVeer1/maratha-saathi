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
  getProfileCopy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

export default function BasicInfoScreen() {
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const relation = useOnboardingStore((state) => state.relation);
  const basicInfo = useOnboardingStore((state) => state.basicInfo);
  const updateBasicInfo = useOnboardingStore((state) => state.updateBasicInfo);
  const { updateGender } = useProfile();

  const [dobOpen, setDobOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);

  const copy = getProfileCopy(managedBy, relation);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StepHeader step={2} showBack={false} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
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
            onChangeText={(fullName) => updateBasicInfo({ fullName })}
          />

          <FormInput
            label="Email"
            required
            placeholder="e.g. prathameshpatil@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={basicInfo.email}
            onChangeText={(email) => updateBasicInfo({ email })}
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
            onSelect={(placeOfBirth) => updateBasicInfo({ placeOfBirth })}
          />

          <DropdownPicker
            label="Sub Caste"
            required
            placeholder="Select Sub Caste"
            value={basicInfo.subCaste}
            options={SUB_CASTE_OPTIONS}
            onSelect={(subCaste) => updateBasicInfo({ subCaste })}
            maxListHeight={360}
          />

          <View style={styles.row}>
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
              }}
            />
            <WheelSelectField
              label="Marital Status"
              pickerTitle="Select Marital Status"
              required
              placeholder="Select"
              value={basicInfo.maritalStatus}
              options={MARITAL_STATUS_OPTIONS}
              onSelect={(maritalStatus) => updateBasicInfo({ maritalStatus })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Height"
              pickerTitle="Select Height"
              required
              placeholder="Select"
              value={basicInfo.height}
              options={HEIGHT_OPTIONS}
              onSelect={(height) => updateBasicInfo({ height })}
            />
            <WheelSelectField
              label="Weight"
              pickerTitle="Select Weight"
              required
              placeholder="Select"
              value={basicInfo.weight}
              options={WEIGHT_OPTIONS}
              onSelect={(weight) => updateBasicInfo({ weight })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Blood Group"
              pickerTitle="Select Blood Group"
              required
              placeholder="Select"
              value={basicInfo.bloodGroup}
              options={BLOOD_GROUP_OPTIONS}
              onSelect={(bloodGroup) => updateBasicInfo({ bloodGroup })}
            />
            <WheelSelectField
              label="Complexion"
              pickerTitle="Select Skin Complexion"
              required
              placeholder="Select"
              value={basicInfo.complexion}
              options={COMPLEXION_OPTIONS}
              onSelect={(complexion) => updateBasicInfo({ complexion })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Physical Disability"
              pickerTitle="Select Physical Disability"
              required
              placeholder="Select"
              value={basicInfo.physicalDisability}
              options={YES_NO_OPTIONS}
              onSelect={(physicalDisability) =>
                updateBasicInfo({
                  physicalDisability,
                  disabilityDetails:
                    physicalDisability === "No"
                      ? ""
                      : basicInfo.disabilityDetails,
                })
              }
            />
            <FormInput
              label="If Yes, Please Specify"
              placeholder="Please Specify"
              editable={basicInfo.physicalDisability === "Yes"}
              value={basicInfo.disabilityDetails}
              onChangeText={(disabilityDetails) =>
                updateBasicInfo({ disabilityDetails })
              }
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Diet"
              pickerTitle="Select Diet"
              required
              placeholder="Select"
              value={basicInfo.diet}
              options={DIET_OPTIONS}
              onSelect={(diet) => updateBasicInfo({ diet })}
            />
            <WheelSelectField
              label="Spectacles"
              pickerTitle="Spectacles"
              required
              placeholder="Select"
              value={basicInfo.spectacles}
              options={YES_NO_OPTIONS}
              onSelect={(spectacles) => updateBasicInfo({ spectacles })}
            />
          </View>

          <FormInput
            label="About Yourself"
            placeholder={copy.aboutPlaceholder}
            multiline
            value={basicInfo.about}
            onChangeText={(about) => updateBasicInfo({ about })}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <StepFooter
        onPrimaryPress={() => {
          if (basicInfo.gender) {
            updateGender(basicInfo.gender);
          }
          router.push("/(onboarding)/address");
        }}
      />

      <DatePickerModal
        visible={dobOpen}
        value={basicInfo.dob}
        onClose={() => setDobOpen(false)}
        onConfirm={(dob) => updateBasicInfo({ dob })}
        defaultYear={1998}
        maxYear={new Date().getFullYear()}
      />

      <TimePickerModal
        visible={timeOpen}
        value={basicInfo.timeOfBirth}
        onClose={() => setTimeOpen(false)}
        onConfirm={(timeOfBirth) => updateBasicInfo({ timeOfBirth })}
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
  pickerText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  placeholderText: {
    color: COLORS.placeholder,
  },
  pressed: {
    opacity: 0.85,
  },
});