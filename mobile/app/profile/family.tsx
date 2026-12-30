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
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
import { WheelSelectField } from "../../src/components/forms/WheelPicker";
import { FormInput } from "../../src/components/ui/Input";
import {
  NATIVE_REGION_OPTIONS,
  SIBLING_COUNT_OPTIONS,
  YES_NO_OPTIONS,
} from "../../src/constants/options";
import { COLORS, SPACING } from "../../src/constants/theme";
import {
  type FamilyData,
  getProfileCopy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

function SectionLabel({ title }: { title: string }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionDot} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

export default function EditFamilyScreen() {
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const relation = useOnboardingStore((state) => state.relation);
  const family = useOnboardingStore((state) => state.family);
  const updateFamily = useOnboardingStore((state) => state.updateFamily);
  const saving = useOnboardingStore((state) => state.saving);
  const syncToBackend = useOnboardingStore((state) => state.syncToBackend);

  const [draft, setDraft] = useState<FamilyData>({ ...family });
  const [saveError, setSaveError] = useState<string | null>(null);
  const copy = getProfileCopy(managedBy, relation);

  const patch = (next: Partial<FamilyData>) => {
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

    const digits = draft.parentMobile.replace(/\D/g, "");
    if (digits && !/^[6-9]\d{9}$/.test(digits)) {
      setSaveError("Enter a valid 10-digit parent mobile number.");
      return;
    }

    setSaveError(null);
    updateFamily({ ...draft, parentMobile: digits });
    try {
      await syncToBackend();
      handleBack();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save family details."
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
        <Text style={styles.title}>Family</Text>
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
          <SectionLabel title="Parents" />

          <FormInput
            label="Father's Name"
            placeholder="Enter Father's Name"
            value={draft.fatherName}
            onChangeText={(fatherName) => patch({ fatherName })}
          />

          <FormInput
            label="Mother's Name"
            placeholder="Enter Mother's Name"
            value={draft.motherName}
            onChangeText={(motherName) => patch({ motherName })}
          />

          <FormInput
            label="Father's/Mother's Mobile No."
            placeholder="Enter Mobile No."
            keyboardType="phone-pad"
            maxLength={10}
            value={draft.parentMobile}
            onChangeText={(parentMobile) =>
              patch({ parentMobile: parentMobile.replace(/\D/g, "") })
            }
          />

          <View style={styles.row}>
            <WheelSelectField
              label={copy.fatherAliveLabel}
              pickerTitle="Is Your Father Alive"
              placeholder="Select"
              value={draft.fatherAlive}
              options={YES_NO_OPTIONS}
              onSelect={(fatherAlive) => patch({ fatherAlive })}
            />
            <WheelSelectField
              label={copy.motherAliveLabel}
              pickerTitle="Is Your Mother Alive"
              placeholder="Select"
              value={draft.motherAlive}
              options={YES_NO_OPTIONS}
              onSelect={(motherAlive) => patch({ motherAlive })}
            />
          </View>

          <SectionLabel title="Siblings" />

          <View style={styles.row}>
            <WheelSelectField
              label="Brother"
              pickerTitle="Brother"
              placeholder="Select"
              value={draft.brothers}
              options={SIBLING_COUNT_OPTIONS}
              onSelect={(brothers) => patch({ brothers })}
            />
            <WheelSelectField
              label="Married Brother"
              pickerTitle="Married Brother"
              placeholder="Select"
              value={draft.marriedBrothers}
              options={SIBLING_COUNT_OPTIONS}
              onSelect={(marriedBrothers) => patch({ marriedBrothers })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Sister"
              pickerTitle="Sister"
              placeholder="Select"
              value={draft.sisters}
              options={SIBLING_COUNT_OPTIONS}
              onSelect={(sisters) => patch({ sisters })}
            />
            <WheelSelectField
              label="Married Sister"
              pickerTitle="Married Sister"
              placeholder="Select"
              value={draft.marriedSisters}
              options={SIBLING_COUNT_OPTIONS}
              onSelect={(marriedSisters) => patch({ marriedSisters })}
            />
          </View>

          <SectionLabel title="Roots & Family Background" />

          <DropdownPicker
            label="Family's Native Region (मूळ प्रदेश)"
            placeholder="Select Region"
            value={draft.nativeRegion}
            options={NATIVE_REGION_OPTIONS}
            onSelect={(nativeRegion) => patch({ nativeRegion })}
          />

          <FormInput
            label="Family's Native Village / Town"
            placeholder="Enter Village/Town"
            value={draft.nativeVillage}
            onChangeText={(nativeVillage) => patch({ nativeVillage })}
          />

          <FormInput
            label="Family Wealth"
            placeholder="e.g. Car, Flat, Bungalow, Rented Shops"
            value={draft.familyWealth}
            onChangeText={(familyWealth) => patch({ familyWealth })}
          />

          <FormInput
            label="Family Relatives"
            placeholder="e.g. Bhosale (Mama), Tapkir, More, Patil, etc."
            multiline
            value={draft.familyRelatives}
            onChangeText={(familyRelatives) => patch({ familyRelatives })}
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
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  sectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primary,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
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
  pressed: { opacity: 0.85 },
});