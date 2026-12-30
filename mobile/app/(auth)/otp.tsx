import { type ComponentRef, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import { useAuth } from "../../src/hooks/useAuth";
import { useOnboardingStore } from "../../src/store/onboardingStore";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 28;

export default function OtpScreen() {
  const params = useLocalSearchParams<{
    mode?: string;
    phone?: string;
    devOtp?: string;
  }>();
  const onboardingPhone = useOnboardingStore((state) => state.mobileNumber);
  const { pendingMobile, sendOtp, verifyOtp, submitting, error, setError } =
    useAuth();

  const phoneParam = typeof params.phone === "string" ? params.phone : "";
  const activePhone = phoneParam || pendingMobile || onboardingPhone;

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [devOtp, setDevOtp] = useState(
    typeof params.devOtp === "string" ? params.devOtp : ""
  );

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
      : "your mobile number";

  const otpCode = digits.join("");
  const isComplete = otpCode.length === OTP_LENGTH;

  const handleDigitChange = (text: string, index: number) => {
    const cleaned = text.replace(/\D/g, "");
    if (error) setError(null);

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

  const handleFillDevOtp = () => {
    if (!/^\d{6}$/.test(devOtp)) return;
    setDigits(devOtp.split(""));
    if (error) setError(null);
    inputsRef.current[OTP_LENGTH - 1]?.focus();
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || submitting) return;
    if (!/^[6-9]\d{9}$/.test(activePhone)) {
      setError("Mobile number is missing. Please go back and try again.");
      return;
    }

    try {
      const res = await sendOtp(activePhone);
      setDevOtp(res.devOtp ?? "");
      setDigits(Array(OTP_LENGTH).fill(""));
      setSecondsLeft(RESEND_SECONDS);
      inputsRef.current[0]?.focus();
    } catch {
      // Error message is exposed by useAuth().error
    }
  };

  const handleVerify = async () => {
    if (!isComplete || submitting) return;
    if (!/^[6-9]\d{9}$/.test(activePhone)) {
      setError("Mobile number is missing. Please go back and try again.");
      return;
    }

    try {
      const res = await verifyOtp(activePhone, otpCode);
      if (res.user.onboardingCompleted) {
        router.replace("/(tabs)/home");
      } else {
        router.replace("/(onboarding)/basic-info");
      }
    } catch {
      // Error message is exposed by useAuth().error
    }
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

          {devOtp ? (
            <Pressable
              onPress={handleFillDevOtp}
              style={styles.devOtpBox}
              accessibilityRole="button"
              accessibilityLabel="Autofill development OTP"
            >
              <Text style={styles.devOtpText}>
                Dev OTP: {devOtp} (tap to fill)
              </Text>
            </Pressable>
          ) : null}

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

          {error ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <View style={styles.resendRow}>
            <Text style={styles.resendLabel}>Didn&apos;t receive?</Text>
            <Pressable
              onPress={() => {
                void handleResend();
              }}
              disabled={secondsLeft > 0 || submitting}
              hitSlop={8}
            >
              <Text
                style={[
                  styles.resendAction,
                  secondsLeft === 0 && !submitting && styles.resendActive,
                ]}
              >
                {secondsLeft > 0 ? `Resend in ${formattedTime}` : "Resend OTP"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={() => {
                void handleVerify();
              }}
              disabled={!isComplete || submitting}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.verifyBtn,
                (!isComplete || submitting) && styles.verifyBtnDisabled,
                isComplete && !submitting && pressed && styles.pressed,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.verifyBtnText}>Verify &amp; Continue</Text>
              )}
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
  devOtpBox: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.noticeBg,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: SPACING.md,
  },
  devOtpText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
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
  errorText: {
    fontSize: 12,
    lineHeight: 17,
    color: "#B91C1C",
    marginBottom: SPACING.sm,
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