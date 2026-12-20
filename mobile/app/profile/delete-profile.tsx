import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useOnboardingStore } from "../../src/store/onboardingStore";

const DELETE_REASONS = [
  "I found a suitable match",
  "I’m taking a break from matrimony",
  "I’m not getting relevant matches",
  "I’m not satisfied with my experience",
  "I’m concerned about privacy or security",
  "Other reason",
] as const;

export default function DeleteProfileScreen() {
  const resetOnboarding = useOnboardingStore((state) => state.resetOnboarding);

  const [selectedReason, setSelectedReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const [confirmVisible, setConfirmVisible] = useState(false);

  const handleOpenConfirm = () => {
    if (!selectedReason) {
      Alert.alert(
        "Select a Reason",
        "Please select a reason before deleting your account."
      );
      return;
    }

    if (selectedReason === "Other reason" && !details.trim()) {
      Alert.alert(
        "Tell Us More",
        "Please briefly enter your reason in the box below."
      );
      return;
    }

    setConfirmVisible(true);
  };

  const handleConfirmDelete = () => {
    setConfirmVisible(false);
    // TODO: call backend DELETE /api/profile with { reason: selectedReason, details: details.trim() }
    resetOnboarding();
    router.replace("/(auth)/select-profile");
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
        <Text style={styles.title}>Delete Profile</Text>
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
          <Text style={styles.prompt}>
            Please select the reason to delete your profile
          </Text>

          <View
            style={styles.reasonsList}
            accessibilityRole="radiogroup"
            accessibilityLabel="Reason to delete your profile"
          >
            {DELETE_REASONS.map((reason) => {
              const selected = selectedReason === reason;
              return (
                <Pressable
                  key={reason}
                  onPress={() => setSelectedReason(reason)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  style={({ pressed }) => [
                    styles.radioRow,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.radioOuter,
                      selected
                        ? styles.radioOuterSelected
                        : styles.radioOuterDefault,
                    ]}
                  >
                    {selected ? <View style={styles.radioInner} /> : null}
                  </View>
                  <Text style={styles.radioLabel}>{reason}</Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Tell us the reason"
            placeholderTextColor={COLORS.placeholder}
            multiline
            textAlignVertical="top"
            style={styles.reasonInput}
          />

          <View style={styles.footer}>
            <Pressable
              onPress={handleOpenConfirm}
              accessibilityRole="button"
              accessibilityLabel="Delete Account"
              style={({ pressed }) => [
                styles.deleteBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.deleteBtnText}>Delete Account</Text>
            </Pressable>

            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              style={({ pressed }) => [
                styles.cancelBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Confirmation Modal */}
      <Modal
        visible={confirmVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setConfirmVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setConfirmVisible(false)}
          accessibilityLabel="Close confirmation dialog"
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={styles.modalTitle}>
              Do you want to delete the profile?
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                onPress={handleConfirmDelete}
                accessibilityRole="button"
                accessibilityLabel="Yes, delete profile"
                style={({ pressed }) => [
                  styles.modalYesBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.modalYesText}>Yes</Text>
              </Pressable>

              <Pressable
                onPress={() => setConfirmVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="No, keep profile"
                style={({ pressed }) => [
                  styles.modalNoBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.modalNoText}>No</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
    flexGrow: 1,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  prompt: {
    fontSize: 13.5,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  reasonsList: {
    gap: 14,
    marginBottom: SPACING.md,
  },
  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterDefault: {
    borderColor: COLORS.dotActive,
  },
  radioOuterSelected: {
    borderColor: COLORS.accent,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.accent,
  },
  radioLabel: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  reasonInput: {
    height: 120,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  footer: {
    marginTop: "auto",
    paddingTop: SPACING.xl,
    gap: 12,
  },
  deleteBtn: {
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  cancelBtn: {
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 20,
    paddingVertical: 22,
    gap: 18,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  modalYesBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  modalYesText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  modalNoBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  modalNoText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});