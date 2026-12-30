import { useState } from "react";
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
import { router } from "expo-router";
import {
  DatePickerModal,
  TimePickerModal,
} from "../../src/components/forms/DatePicker";
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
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
import {
  type BasicInfoData,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

export default function EditAboutScreen() {
  const basicInfo = useOnboardingStore((state) => state.basicInfo);
  const updateBasicInfo = useOnboardingStore((state) => state.updateBasicInfo);
  const saving = useOnboardingStore((state) => state.saving);
  const syncToBackend = useOnboardingStore((state) => state.syncToBackend);

  const [draft, setDraft] = useState<BasicInfoData>({ ...basicInfo });
  const [dobOpen, setDobOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const patch = (next: Partial<BasicInfoData>) => {
    if (saveError) setSaveError(null);
    setDraft((prev) => ({ ...prev, ...next }));
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/profile/edit");
    }
  };

  const handleSave = async () => {
    if (saving) return;

    const trimmedEmail = draft.email.trim();
    if (
      trimmedEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
    ) {
      setSaveError("Enter a valid email address.");
      return;
    }

    setSaveError(null);
    updateBasicInfo(draft);
    try {
      await syncToBackend();
      handleBack();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save profile details."
      );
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
        <Text style={styles.title}>About Yourself</Text>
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
          <FormInput
            label="Full Name"
            placeholder="Full Name"
            value={draft.fullName}
            onChangeText={(fullName) => patch({ fullName })}
          />

          <FormInput
            label="Email"
            placeholder="e.g. name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={draft.email}
            onChangeText={(email) => patch({ email })}
          />

          <View style={styles.row}>
            <View style={styles.fieldCol}>
              <Text style={styles.label}>Date of Birth</Text>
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
                    !draft.dob && styles.placeholderText,
                  ]}
                >
                  {draft.dob || "DD/MM/YYYY"}
                </Text>
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={COLORS.accent}
                />
              </Pressable>
            </View>

            <View style={styles.fieldCol}>
              <Text style={styles.label}>Time of Birth</Text>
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
                    !draft.timeOfBirth && styles.placeholderText,
                  ]}
                >
                  {draft.timeOfBirth || "HH:MM AM"}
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
            placeholder="Select Place"
            searchable
            searchPlaceholder="Search Place"
            value={draft.placeOfBirth}
            options={PLACE_OPTIONS}
            onSelect={(placeOfBirth) => patch({ placeOfBirth })}
          />

          <DropdownPicker
            label="Sub Caste"
            placeholder="Select Sub Caste"
            value={draft.subCaste}
            options={SUB_CASTE_OPTIONS}
            onSelect={(subCaste) => patch({ subCaste })}
            maxListHeight={360}
          />

          <View style={styles.row}>
            <WheelSelectField
              label="Gender"
              pickerTitle="Select Gender"
              placeholder="Select"
              value={draft.gender}
              options={GENDER_OPTIONS}
              onSelect={(gender) => patch({ gender })}
            />
            <WheelSelectField
              label="Marital Status"
              pickerTitle="Select Marital Status"
              placeholder="Select"
              value={draft.maritalStatus}
              options={MARITAL_STATUS_OPTIONS}
              onSelect={(maritalStatus) => patch({ maritalStatus })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Height"
              pickerTitle="Select Height"
              placeholder="Select"
              value={draft.height}
              options={HEIGHT_OPTIONS}
              onSelect={(height) => patch({ height })}
            />
            <WheelSelectField
              label="Weight"
              pickerTitle="Select Weight"
              placeholder="Select"
              value={draft.weight}
              options={WEIGHT_OPTIONS}
              onSelect={(weight) => patch({ weight })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Blood Group"
              pickerTitle="Select Blood Group"
              placeholder="Select"
              value={draft.bloodGroup}
              options={BLOOD_GROUP_OPTIONS}
              onSelect={(bloodGroup) => patch({ bloodGroup })}
            />
            <WheelSelectField
              label="Complexion"
              pickerTitle="Select Skin Complexion"
              placeholder="Select"
              value={draft.complexion}
              options={COMPLEXION_OPTIONS}
              onSelect={(complexion) => patch({ complexion })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Physical Disability"
              pickerTitle="Select Physical Disability"
              placeholder="Select"
              value={draft.physicalDisability}
              options={YES_NO_OPTIONS}
              onSelect={(physicalDisability) =>
                patch({
                  physicalDisability,
                  disabilityDetails:
                    physicalDisability === "No" ? "" : draft.disabilityDetails,
                })
              }
            />
            <FormInput
              label="If Yes, Please Specify"
              placeholder="Please Specify"
              editable={draft.physicalDisability === "Yes"}
              value={draft.disabilityDetails}
              onChangeText={(disabilityDetails) => patch({ disabilityDetails })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Diet"
              pickerTitle="Select Diet"
              placeholder="Select"
              value={draft.diet}
              options={DIET_OPTIONS}
              onSelect={(diet) => patch({ diet })}
            />
            <WheelSelectField
              label="Spectacles"
              pickerTitle="Spectacles"
              placeholder="Select"
              value={draft.spectacles}
              options={YES_NO_OPTIONS}
              onSelect={(spectacles) => patch({ spectacles })}
            />
          </View>

          <FormInput
            label="About Yourself"
            placeholder="Write a brief introduction about yourself"
            multiline
            value={draft.about}
            onChangeText={(about) => patch({ about })}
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

      <DatePickerModal
        visible={dobOpen}
        value={draft.dob}
        onClose={() => setDobOpen(false)}
        onConfirm={(dob) => patch({ dob })}
        defaultYear={1998}
        maxYear={new Date().getFullYear()}
      />

      <TimePickerModal
        visible={timeOpen}
        value={draft.timeOfBirth}
        onClose={() => setTimeOpen(false)}
        onConfirm={(timeOfBirth) => patch({ timeOfBirth })}
      />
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
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  fieldCol: { flex: 1 },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textPrimary,
    marginBottom: 6,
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
  placeholderText: { color: COLORS.placeholder },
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
  pressed: { opacity: 0.85 },
});