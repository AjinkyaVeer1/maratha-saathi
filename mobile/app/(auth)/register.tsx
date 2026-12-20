import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { FormInput } from "../../src/components/ui/Input";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useOnboardingStore } from "../../src/store/onboardingStore";

export default function MobileNumberScreen() {
  const mobileNumber = useOnboardingStore((state) => state.mobileNumber);
  const setMobileNumber = useOnboardingStore((state) => state.setMobileNumber);

  const isValid = mobileNumber.length === 10;

  const handleChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, "").slice(0, 10);
    setMobileNumber(digitsOnly);
  };

  const handleSendOtp = () => {
    if (!isValid) return;
    // TODO: call backend POST /api/auth/send-otp
    router.push("/(auth)/otp");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.container}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Ionicons
              name="chevron-back"
              size={22}
              color={COLORS.textPrimary}
            />
          </Pressable>

          <Text style={styles.title}>Enter your mobile{"\n"}number</Text>
          <Text style={styles.subtitle}>
            We&apos;ll send a one-time password to verify your identity.
          </Text>

          <View style={styles.inputRow}>
            <FormInput
              placeholder="Mobile Number"
              keyboardType="phone-pad"
              maxLength={10}
              value={mobileNumber}
              onChangeText={handleChange}
              autoFocus
            />
          </View>

          <View style={styles.noticeBox}>
            <Ionicons
              name="shield-outline"
              size={18}
              color={COLORS.accent}
            />
            <Text style={styles.noticeText}>
              Your number is used only for verification and is never shown
              publicly.
            </Text>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={handleSendOtp}
              disabled={!isValid}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.sendBtn,
                !isValid && styles.sendBtnDisabled,
                isValid && pressed && styles.pressed,
              ]}
            >
              <Text style={styles.sendBtnText}>Send OTP</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  container: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: "flex-start",
    justifyContent: "center",
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 28,
    lineHeight: 35,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  inputRow: {
    height: 48,
    marginBottom: SPACING.md,
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.noticeBg,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  footer: {
    marginTop: "auto",
    paddingBottom: SPACING.lg,
  },
  sendBtn: {
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  sendBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});