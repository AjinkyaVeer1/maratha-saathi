import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
import {
  StepFooter,
  StepHeader,
} from "../../src/components/forms/StepProgress";
import { FormInput } from "../../src/components/ui/Input";
import {
  CITY_OPTIONS,
  COUNTRY_OPTIONS,
  STATE_OPTIONS,
} from "../../src/constants/options";
import { COLORS, SPACING } from "../../src/constants/theme";
import { useOnboardingStore } from "../../src/store/onboardingStore";

export default function AddressScreen() {
  const address = useOnboardingStore((state) => state.address);
  const updateAddress = useOnboardingStore((state) => state.updateAddress);

  const goNext = () => router.push("/(onboarding)/family-background");

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StepHeader step={3} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Address</Text>

          <DropdownPicker
            label="Country"
            required
            placeholder="Select Country"
            value={address.country}
            options={COUNTRY_OPTIONS}
            onSelect={(country) => updateAddress({ country })}
          />

          <DropdownPicker
            label="State"
            required
            placeholder="Select State"
            value={address.state}
            options={STATE_OPTIONS}
            onSelect={(state) => updateAddress({ state })}
          />

          <DropdownPicker
            label="City"
            required
            placeholder="Select City"
            value={address.city}
            options={CITY_OPTIONS}
            onSelect={(city) => updateAddress({ city })}
          />

          <FormInput
            label="Landmark"
            required
            placeholder="Enter Landmark"
            value={address.landmark}
            onChangeText={(landmark) => updateAddress({ landmark })}
          />

          <FormInput
            label="House/Flat no"
            required
            placeholder="Enter House/Flat no"
            value={address.houseFlatNo}
            onChangeText={(houseFlatNo) => updateAddress({ houseFlatNo })}
          />

          <FormInput
            label="PINCODE"
            required
            placeholder="Enter PINCODE"
            keyboardType="number-pad"
            maxLength={6}
            value={address.pincode}
            onChangeText={(pincode) =>
              updateAddress({ pincode: pincode.replace(/\D/g, "") })
            }
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <StepFooter
        onPrimaryPress={goNext}
        secondaryLabel="I will fill this later"
        secondaryVariant="link"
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
    marginBottom: 4,
  },
});