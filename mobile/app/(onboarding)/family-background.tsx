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
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
import {
  StepFooter,
  StepHeader,
} from "../../src/components/forms/StepProgress";
import { WheelSelectField } from "../../src/components/forms/WheelPicker";
import { FormInput } from "../../src/components/ui/Input";
import {
  NATIVE_REGION_OPTIONS,
  SIBLING_COUNT_OPTIONS,
  YES_NO_OPTIONS,
} from "../../src/constants/options";
import { COLORS, SPACING } from "../../src/constants/theme";
import {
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

export default function FamilyBackgroundScreen() {
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const relation = useOnboardingStore((state) => state.relation);
  const family = useOnboardingStore((state) => state.family);
  const updateFamily = useOnboardingStore((state) => state.updateFamily);

  const copy = getProfileCopy(managedBy, relation);

  const goNext = () => router.push("/(onboarding)/education-career");

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StepHeader step={4} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Family</Text>

          <SectionLabel title="Parents" />

          <FormInput
            label="Father's Name"
            required
            placeholder="Enter Father's Name"
            value={family.fatherName}
            onChangeText={(fatherName) => updateFamily({ fatherName })}
          />

          <FormInput
            label="Mother's Name"
            required
            placeholder="Enter Mother's Name"
            value={family.motherName}
            onChangeText={(motherName) => updateFamily({ motherName })}
          />

          <FormInput
            label="Father's/Mother's Mobile No."
            required
            placeholder="Enter Mobile No."
            keyboardType="phone-pad"
            maxLength={10}
            value={family.parentMobile}
            onChangeText={(parentMobile) =>
              updateFamily({ parentMobile: parentMobile.replace(/\D/g, "") })
            }
          />

          <View style={styles.row}>
            <WheelSelectField
              label={copy.fatherAliveLabel}
              pickerTitle="Is Your Father Alive"
              required
              placeholder="Select"
              value={family.fatherAlive}
              options={YES_NO_OPTIONS}
              onSelect={(fatherAlive) => updateFamily({ fatherAlive })}
            />
            <WheelSelectField
              label={copy.motherAliveLabel}
              pickerTitle="Is Your Mother Alive"
              required
              placeholder="Select"
              value={family.motherAlive}
              options={YES_NO_OPTIONS}
              onSelect={(motherAlive) => updateFamily({ motherAlive })}
            />
          </View>

          <SectionLabel title="Siblings" />

          <View style={styles.row}>
            <WheelSelectField
              label="Brother"
              pickerTitle="Brother"
              required
              placeholder="Select"
              value={family.brothers}
              options={SIBLING_COUNT_OPTIONS}
              onSelect={(brothers) => updateFamily({ brothers })}
            />
            <WheelSelectField
              label="Married Brother"
              pickerTitle="Married Brother"
              required
              placeholder="Select"
              value={family.marriedBrothers}
              options={SIBLING_COUNT_OPTIONS}
              onSelect={(marriedBrothers) => updateFamily({ marriedBrothers })}
            />
          </View>

          <View style={styles.row}>
            <WheelSelectField
              label="Sister"
              pickerTitle="Sister"
              required
              placeholder="Select"
              value={family.sisters}
              options={SIBLING_COUNT_OPTIONS}
              onSelect={(sisters) => updateFamily({ sisters })}
            />
            <WheelSelectField
              label="Married Sister"
              pickerTitle="Married Sister"
              required
              placeholder="Select"
              value={family.marriedSisters}
              options={SIBLING_COUNT_OPTIONS}
              onSelect={(marriedSisters) => updateFamily({ marriedSisters })}
            />
          </View>

          <SectionLabel title="Roots & Family Background" />

          <DropdownPicker
            label="Family's Native Region (मूळ प्रदेश)"
            required
            placeholder="Select Region"
            value={family.nativeRegion}
            options={NATIVE_REGION_OPTIONS}
            onSelect={(nativeRegion) => updateFamily({ nativeRegion })}
          />

          <FormInput
            label="Family's Native Village / Town"
            required
            placeholder="Enter Village/Town"
            value={family.nativeVillage}
            onChangeText={(nativeVillage) => updateFamily({ nativeVillage })}
          />

          <FormInput
            label="Family Wealth"
            placeholder="e.g. Car, Flat, Bungalow, Rented Shops"
            value={family.familyWealth}
            onChangeText={(familyWealth) => updateFamily({ familyWealth })}
          />

          <FormInput
            label="Family Relatives"
            placeholder="e.g. Bhosale (Mama), Tapkir, More, Patil, etc."
            multiline
            value={family.familyRelatives}
            onChangeText={(familyRelatives) =>
              updateFamily({ familyRelatives })
            }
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
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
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
});