import { type ComponentRef, type ReactNode, useMemo, useRef, useState } from "react";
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
  type FamilyData,
  getProfileCopy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type FamilyErrors = Partial<Record<keyof FamilyData, string>>;

const SAME_AS_LOGIN_MSG =
  "Use a different number than the one used for login.";

function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 10) return "";
  return digits.slice(-10);
}

function parseSiblingCount(value: string): number | null {
  const normalized = value.trim().toLowerCase();
  if (normalized === "none") return 0;
  if (/^\d+$/.test(normalized)) return Number.parseInt(normalized, 10);
  return null;
}

function SectionLabel({ title }: { title: string }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionDot} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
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

export default function FamilyBackgroundScreen() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const relation = useOnboardingStore((state) => state.relation);
  const mobileNumber = useOnboardingStore((state) => state.mobileNumber);
  const family = useOnboardingStore((state) => state.family);
  const updateFamily = useOnboardingStore((state) => state.updateFamily);
  const saving = useOnboardingStore((state) => state.saving);
  const syncToBackend = useOnboardingStore((state) => state.syncToBackend);

  const [errors, setErrors] = useState<FamilyErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const copy = getProfileCopy(managedBy, relation);

  const loginMobile = useMemo(
    () => normalizeMobile(mobileNumber),
    [mobileNumber]
  );

  const clearErrors = (...keys: (keyof FamilyData)[]) => {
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
    const next: FamilyErrors = {};

    if (!family.fatherName.trim()) {
      next.fatherName = "Father's Name is required.";
    }
    if (!family.motherName.trim()) {
      next.motherName = "Mother's Name is required.";
    }

    const digits = family.parentMobile.replace(/\D/g, "");
    if (!digits) {
      next.parentMobile = "Mobile number is required.";
    } else if (loginMobile && digits === loginMobile) {
      next.parentMobile = SAME_AS_LOGIN_MSG;
    } else if (!/^[6-9]\d{9}$/.test(digits)) {
      next.parentMobile = "Enter a valid 10-digit mobile number.";
    }

    if (!family.fatherAlive.trim()) {
      next.fatherAlive = "Required.";
    }
    if (!family.motherAlive.trim()) {
      next.motherAlive = "Required.";
    }
    if (!family.brothers.trim()) {
      next.brothers = "Required.";
    }
    if (!family.marriedBrothers.trim()) {
      next.marriedBrothers = "Required.";
    }
    if (!family.sisters.trim()) {
      next.sisters = "Required.";
    }
    if (!family.marriedSisters.trim()) {
      next.marriedSisters = "Required.";
    }

    const totalBrothers = parseSiblingCount(family.brothers);
    const marriedBrothers = parseSiblingCount(family.marriedBrothers);
    if (
      totalBrothers !== null &&
      marriedBrothers !== null &&
      marriedBrothers > totalBrothers
    ) {
      next.marriedBrothers = "Cannot exceed total brothers.";
    }

    const totalSisters = parseSiblingCount(family.sisters);
    const marriedSisters = parseSiblingCount(family.marriedSisters);
    if (
      totalSisters !== null &&
      marriedSisters !== null &&
      marriedSisters > totalSisters
    ) {
      next.marriedSisters = "Cannot exceed total sisters.";
    }

    if (!family.nativeRegion.trim()) {
      next.nativeRegion = "Native Region is required.";
    }
    if (!family.nativeVillage.trim()) {
      next.nativeVillage = "Native Village / Town is required.";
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
      router.push("/(onboarding)/education-career");
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save family details."
      );
    }
  };

  const handleSkip = () => {
    if (saving) return;
    setErrors({});
    setSaveError(null);
    router.push("/(onboarding)/education-career");
  };

  const activeErrorMessages = Object.values(errors).filter(Boolean);
  const hasErrors = activeErrorMessages.length > 0;
  const onlySameNumberError =
    activeErrorMessages.length === 1 &&
    errors.parentMobile === SAME_AS_LOGIN_MSG;

  const summaryMessage = saving
    ? "Saving..."
    : saveError ||
      (hasErrors
        ? onlySameNumberError
          ? SAME_AS_LOGIN_MSG
          : "Please fill in all required fields marked with *."
        : null);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StepHeader step={4} />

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
          <Text style={styles.title}>Family</Text>

          <SectionLabel title="Parents" />

          <FormInput
            label="Father's Name"
            required
            placeholder="Enter Father's Name"
            value={family.fatherName}
            error={errors.fatherName}
            onChangeText={(fatherName) => {
              updateFamily({ fatherName });
              clearErrors("fatherName");
            }}
          />

          <FormInput
            label="Mother's Name"
            required
            placeholder="Enter Mother's Name"
            value={family.motherName}
            error={errors.motherName}
            onChangeText={(motherName) => {
              updateFamily({ motherName });
              clearErrors("motherName");
            }}
          />

          <FormInput
            label="Father's/Mother's Mobile No."
            required
            placeholder="Enter Mobile No."
            keyboardType="phone-pad"
            maxLength={10}
            value={family.parentMobile}
            error={errors.parentMobile}
            onChangeText={(raw) => {
              const digits = raw.replace(/\D/g, "").slice(0, 10);
              updateFamily({ parentMobile: digits });

              if (loginMobile && digits.length === 10 && digits === loginMobile) {
                setErrors((prev) => ({
                  ...prev,
                  parentMobile: SAME_AS_LOGIN_MSG,
                }));
              } else {
                clearErrors("parentMobile");
              }
            }}
          />

          <View style={styles.row}>
            <WheelFieldWithError error={errors.fatherAlive}>
              <WheelSelectField
                label={copy.fatherAliveLabel}
                pickerTitle="Is Your Father Alive"
                required
                placeholder="Select"
                value={family.fatherAlive}
                options={YES_NO_OPTIONS}
                onSelect={(fatherAlive) => {
                  updateFamily({ fatherAlive });
                  clearErrors("fatherAlive");
                }}
              />
            </WheelFieldWithError>
            <WheelFieldWithError error={errors.motherAlive}>
              <WheelSelectField
                label={copy.motherAliveLabel}
                pickerTitle="Is Your Mother Alive"
                required
                placeholder="Select"
                value={family.motherAlive}
                options={YES_NO_OPTIONS}
                onSelect={(motherAlive) => {
                  updateFamily({ motherAlive });
                  clearErrors("motherAlive");
                }}
              />
            </WheelFieldWithError>
          </View>

          <SectionLabel title="Siblings" />

          <View style={styles.row}>
            <WheelFieldWithError error={errors.brothers}>
              <WheelSelectField
                label="Brother"
                pickerTitle="Brother"
                required
                placeholder="Select"
                value={family.brothers}
                options={SIBLING_COUNT_OPTIONS}
                onSelect={(brothers) => {
                  updateFamily({ brothers });
                  clearErrors("brothers", "marriedBrothers");
                }}
              />
            </WheelFieldWithError>
            <WheelFieldWithError error={errors.marriedBrothers}>
              <WheelSelectField
                label="Married Brother"
                pickerTitle="Married Brother"
                required
                placeholder="Select"
                value={family.marriedBrothers}
                options={SIBLING_COUNT_OPTIONS}
                onSelect={(marriedBrothers) => {
                  updateFamily({ marriedBrothers });
                  clearErrors("marriedBrothers");
                }}
              />
            </WheelFieldWithError>
          </View>

          <View style={styles.row}>
            <WheelFieldWithError error={errors.sisters}>
              <WheelSelectField
                label="Sister"
                pickerTitle="Sister"
                required
                placeholder="Select"
                value={family.sisters}
                options={SIBLING_COUNT_OPTIONS}
                onSelect={(sisters) => {
                  updateFamily({ sisters });
                  clearErrors("sisters", "marriedSisters");
                }}
              />
            </WheelFieldWithError>
            <WheelFieldWithError error={errors.marriedSisters}>
              <WheelSelectField
                label="Married Sister"
                pickerTitle="Married Sister"
                required
                placeholder="Select"
                value={family.marriedSisters}
                options={SIBLING_COUNT_OPTIONS}
                onSelect={(marriedSisters) => {
                  updateFamily({ marriedSisters });
                  clearErrors("marriedSisters");
                }}
              />
            </WheelFieldWithError>
          </View>

          <SectionLabel title="Roots & Family Background" />

          <DropdownPicker
            label="Family's Native Region (मूळ प्रदेश)"
            required
            placeholder="Select Region"
            value={family.nativeRegion}
            options={NATIVE_REGION_OPTIONS}
            error={errors.nativeRegion}
            onSelect={(nativeRegion) => {
              updateFamily({ nativeRegion });
              clearErrors("nativeRegion");
            }}
          />

          <FormInput
            label="Family's Native Village / Town"
            required
            placeholder="Enter Village/Town"
            value={family.nativeVillage}
            error={errors.nativeVillage}
            onChangeText={(nativeVillage) => {
              updateFamily({ nativeVillage });
              clearErrors("nativeVillage");
            }}
          />

          <FormInput
            label="Family Wealth"
            placeholder="e.g. Car, Flat, Bungalow, Rented Shops"
            value={family.familyWealth}
            onChangeText={(familyWealth) => {
              updateFamily({ familyWealth });
              if (saveError) setSaveError(null);
            }}
          />

          <FormInput
            label="Family Relatives"
            placeholder="e.g. Bhosale (Mama), Tapkir, More, Patil, etc."
            multiline
            value={family.familyRelatives}
            onChangeText={(familyRelatives) => {
              updateFamily({ familyRelatives });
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
  fieldCol: {
    flex: 1,
    minWidth: 0,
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