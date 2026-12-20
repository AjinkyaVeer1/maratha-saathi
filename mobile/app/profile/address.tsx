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
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
import { FormInput } from "../../src/components/ui/Input";
import {
  CITY_OPTIONS,
  COUNTRY_OPTIONS,
  STATE_OPTIONS,
} from "../../src/constants/options";
import { COLORS, SPACING } from "../../src/constants/theme";
import {
  type AddressData,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

export default function EditAddressScreen() {
  const address = useOnboardingStore((state) => state.address);
  const updateAddress = useOnboardingStore((state) => state.updateAddress);

  const [draft, setDraft] = useState<AddressData>({ ...address });

  const patch = (next: Partial<AddressData>) =>
    setDraft((prev) => ({ ...prev, ...next }));

  const handleSave = () => {
    // TODO: PATCH /api/profile/address
    updateAddress(draft);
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
        <Text style={styles.title}>Address</Text>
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
          <DropdownPicker
            label="Country"
            placeholder="Select Country"
            value={draft.country}
            options={COUNTRY_OPTIONS}
            onSelect={(country) => patch({ country })}
          />

          <DropdownPicker
            label="State"
            placeholder="Select State"
            value={draft.state}
            options={STATE_OPTIONS}
            onSelect={(state) => patch({ state })}
          />

          <DropdownPicker
            label="City"
            placeholder="Select City"
            value={draft.city}
            options={CITY_OPTIONS}
            onSelect={(city) => patch({ city })}
          />

          <FormInput
            label="Landmark"
            placeholder="Enter Landmark"
            value={draft.landmark}
            onChangeText={(landmark) => patch({ landmark })}
          />

          <FormInput
            label="House/Flat no"
            placeholder="Enter House/Flat no"
            value={draft.houseFlatNo}
            onChangeText={(houseFlatNo) => patch({ houseFlatNo })}
          />

          <FormInput
            label="PINCODE"
            placeholder="Enter PINCODE"
            keyboardType="number-pad"
            maxLength={6}
            value={draft.pincode}
            onChangeText={(pincode) =>
              patch({ pincode: pincode.replace(/\D/g, "") })
            }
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