import { type ComponentRef, useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useOnboardingStore } from "../../src/store/onboardingStore";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 28;

export default function OtpScreen() {
  const params = useLocalSearchParams<{ mode?: string; phone?: string }>();
  const onboardingPhone = useOnboardingStore((state) => state.mobileNumber);

  const isLogin = params.mode === "login";
  const activePhone =
    typeof params.phone === "string" && params.phone.length > 0
      ? params.phone
      : onboardingPhone;

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  const inputsRef = useRef<Array<ComponentRef<typeof TextInput> | null>>([]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const maskedPhone =
    activePhone.length >= 4
      ? `+91-******${activePhone.slice(-4)}`
      : "+91-******8796";

  const otpCode = digits.join("");
  const isComplete = otpCode.length === OTP_LENGTH;

  const handleDigitChange = (text: string, index: number) => {
    const cleaned = text.replace(/\D/g, "");

    if (cleaned.length > 1) {
      const next = [...digits];
      cleaned
        .slice(0, OTP_LENGTH - index)
        .split("")
        .forEach((char, offset) => {
          next[index + offset] = char;
        });
      setDigits(next);
      const nextFocus = Math.min(index + cleaned.length, OTP_LENGTH - 1);
      inputsRef.current[nextFocus]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (cleaned && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleResend = () => {
    if (secondsLeft > 0) return;
    // TODO: call backend resend OTP endpoint based on isLogin
    setSecondsLeft(RESEND_SECONDS);
  };

  const handleVerify = () => {
    if (!isComplete) return;

    if (isLogin) {
      // TODO: verify otpCode via backend login endpoint and store JWT in authStore
      router.replace("/(tabs)/home");
      return;
    }

    // TODO: verify otpCode via backend signup endpoint
    router.push("/(onboarding)/basic-info");
  };

  const formattedTime = `0:${secondsLeft.toString().padStart(2, "0")}`;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.container}>
          <Text style={styles.title}>Enter OTP</Text>
          <Text style={styles.subtitle}>Sent to {maskedPhone}</Text>

          <View style={styles.otpRow}>
            {digits.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputsRef.current[index] = ref;
                }}
                value={digit}
                onChangeText={(text) => handleDigitChange(text, index)}
                onKeyPress={({ nativeEvent }) =>
                  handleKeyPress(nativeEvent.key, index)
                }
                onFocus={() => setFocusedIndex(index)}
                keyboardType="number-pad"
                maxLength={OTP_LENGTH}
                textContentType="oneTimeCode"
                selectTextOnFocus
                style={[
                  styles.otpBox,
                  focusedIndex === index && styles.otpBoxFocused,
                ]}
              />
            ))}
          </View>

          <View style={styles.resendRow}>
            <Text style={styles.resendLabel}>Didn&apos;t receive?</Text>
            <Pressable
              onPress={handleResend}
              disabled={secondsLeft > 0}
              hitSlop={8}
            >
              <Text
                style={[
                  styles.resendAction,
                  secondsLeft === 0 && styles.resendActive,
                ]}
              >
                {secondsLeft > 0 ? `Resend in ${formattedTime}` : "Resend OTP"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={handleVerify}
              disabled={!isComplete}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.verifyBtn,
                !isComplete && styles.verifyBtnDisabled,
                isComplete && pressed && styles.pressed,
              ]}
            >
              <Text style={styles.verifyBtnText}>Verify &amp; Continue</Text>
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
    paddingTop: SPACING.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: SPACING.md,
  },
  otpBox: {
    flex: 1,
    height: 52,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  otpBoxFocused: {
    borderColor: COLORS.accent,
    borderWidth: 1.5,
  },
  resendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  resendLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  resendAction: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  resendActive: {
    color: COLORS.accent,
  },
  footer: {
    marginTop: "auto",
    paddingBottom: SPACING.lg,
  },
  verifyBtn: {
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  verifyBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  verifyBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});