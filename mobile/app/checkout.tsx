import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../src/constants/theme";
import { useProfile } from "../src/context/ProfileContext";
import { useAuth } from "../src/hooks/useAuth";
import { paymentService } from "../src/services/payment.service";
import { type MembershipPlanId, useMatchStore } from "../src/store/matchStore";

interface AppliedCouponState {
  code: string;
  message: string;
  planPricePaise: number;
  discountPaise: number;
  finalPaise: number;
}

interface LivePlanDetails {
  code: "Silver" | "Gold";
  name: string;
  pricePaise: number;
  durationDays: number;
}

function formatInr(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

function formatValidity(days: number): string {
  if (days === 180) return "Valid for 6 months";
  if (days === 365) return "Valid for 12 months";
  return `Valid for ${days} days`;
}

export default function CheckoutScreen() {
  const params = useLocalSearchParams<{ planId?: string }>();
  const { refreshUser } = useAuth();
  const { refreshProfile } = useProfile();
  const selectPlan = useMatchStore((state) => state.selectPlan);

  const selectedPlanId: Exclude<MembershipPlanId, "free"> =
    params.planId === "gold" ? "gold" : "silver";
  const backendPlanCode: "Silver" | "Gold" =
    selectedPlanId === "gold" ? "Gold" : "Silver";

  const [plan, setPlan] = useState<LivePlanDetails | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [planError, setPlanError] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] =
    useState<AppliedCouponState | null>(null);
  const [couponError, setCouponError] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");

  const loadPlan = useCallback(async () => {
    setLoadingPlan(true);
    setPlanError(null);
    try {
      const res = await paymentService.getPlans();
      const match = res.plans.find((p) => p.code === backendPlanCode);
      if (!match) {
        setPlanError(`${backendPlanCode} plan is currently unavailable.`);
        setPlan(null);
        return;
      }
      setPlan({
        code: backendPlanCode,
        name: match.code,
        pricePaise: match.pricePaise,
        durationDays: match.durationDays,
      });
    } catch (err) {
      setPlanError(
        err instanceof Error ? err.message : "Could not load plan pricing."
      );
      setPlan(null);
    } finally {
      setLoadingPlan(false);
    }
  }, [backendPlanCode]);

  useEffect(() => {
    void loadPlan();
  }, [loadPlan]);

  const planPricePaise = appliedCoupon?.planPricePaise ?? plan?.pricePaise ?? 0;
  const discountPaise = appliedCoupon?.discountPaise ?? 0;
  const finalPaise = appliedCoupon?.finalPaise ?? planPricePaise;
  // Matches backend payments.ts GST-inclusive calculation
  const includedGstPaise = Math.round(finalPaise - finalPaise / 1.18);

  const handleApplyCoupon = async () => {
    const normalized = couponInput.trim().toUpperCase();
    if (!normalized) {
      setCouponError("Enter a coupon code.");
      return;
    }
    if (!plan || validatingCoupon || paying) return;

    setValidatingCoupon(true);
    setCouponError("");
    setPayError("");
    try {
      const res = await paymentService.validateCoupon(
        normalized,
        backendPlanCode
      );
      setAppliedCoupon(res);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(
        err instanceof Error ? err.message : "Could not validate coupon."
      );
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
    setPayError("");
  };

  const handlePay = async () => {
    if (!plan || paying || validatingCoupon) return;

    setPaying(true);
    setPayError("");
    try {
      const res = await paymentService.checkoutLocal(
        backendPlanCode,
        appliedCoupon?.code
      );
      selectPlan(selectedPlanId);
      await Promise.all([
        refreshUser().catch(() => {}),
        refreshProfile().catch(() => {}),
      ]);

      const expiryText = res.expiresAt
        ? new Date(res.expiresAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "";

      Alert.alert(
        `${res.plan} Activated`,
        `Local checkout completed for ${formatInr(res.paidPaise)}.${
          expiryText ? ` Active until ${expiryText}.` : ""
        }`,
        [
          {
            text: "Go to Profile",
            onPress: () => router.replace("/(tabs)/profile"),
          },
        ]
      );
    } catch (err) {
      setPayError(
        err instanceof Error
          ? err.message
          : "Payment failed. Online checkout is only enabled in development right now."
      );
    } finally {
      setPaying(false);
    }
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
        <View>
          <Text style={styles.headerCaption}>Secure Checkout</Text>
          <Text style={styles.title}>Complete Payment</Text>
        </View>
      </View>

      {loadingPlan ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : planError || !plan ? (
        <View style={styles.centerState}>
          <Text style={styles.errorStateText}>
            {planError || "Plan unavailable."}
          </Text>
          <Pressable
            onPress={() => {
              void loadPlan();
            }}
            style={({ pressed }) => [
              styles.retryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Plan Summary Card */}
              <View style={styles.card}>
                <View style={styles.planTopRow}>
                  <View style={styles.iconCircle}>
                    <MaterialCommunityIcons
                      name="crown-outline"
                      size={26}
                      color={COLORS.textPrimary}
                    />
                  </View>
                  <View style={styles.planInfo}>
                    <Text style={styles.planName}>{plan.name}</Text>
                    <Text style={styles.planPrice}>
                      ₹ {Math.round(planPricePaise / 100)}
                    </Text>
                    <Text style={styles.planValidity}>
                      {formatValidity(plan.durationDays)}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Plan Price</Text>
                  <Text style={styles.breakdownValue}>
                    {formatInr(planPricePaise)}
                  </Text>
                </View>

                {appliedCoupon ? (
                  <View style={styles.breakdownRow}>
                    <Text style={styles.discountLabel}>
                      Coupon ({appliedCoupon.code})
                    </Text>
                    <Text style={styles.discountValue}>
                      -{formatInr(discountPaise)}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>
                    Includes GST (18%)
                  </Text>
                  <Text style={styles.breakdownValue}>
                    {formatInr(includedGstPaise)}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.breakdownRow}>
                  <Text style={styles.totalLabel}>Total Payable</Text>
                  <Text style={styles.totalValue}>
                    {formatInr(finalPaise)}
                  </Text>
                </View>
              </View>

              {/* Apply Coupon Card */}
              <View style={styles.card}>
                <Text style={styles.couponTitle}>Apply Coupon</Text>

                <View style={styles.couponRow}>
                  <TextInput
                    value={couponInput}
                    onChangeText={(text) => {
                      setCouponInput(text);
                      if (couponError) setCouponError("");
                    }}
                    editable={!appliedCoupon && !validatingCoupon && !paying}
                    autoCapitalize="characters"
                    placeholder="Enter coupon code"
                    placeholderTextColor={COLORS.placeholder}
                    style={[
                      styles.couponInput,
                      appliedCoupon && styles.couponInputDisabled,
                    ]}
                  />

                  {appliedCoupon ? (
                    <Pressable
                      onPress={handleRemoveCoupon}
                      disabled={paying}
                      style={({ pressed }) => [
                        styles.applyBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.applyBtnText}>Remove</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => {
                        void handleApplyCoupon();
                      }}
                      disabled={validatingCoupon || paying}
                      style={({ pressed }) => [
                        styles.applyBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      {validatingCoupon ? (
                        <ActivityIndicator size="small" color={COLORS.accent} />
                      ) : (
                        <Text style={styles.applyBtnText}>Apply</Text>
                      )}
                    </Pressable>
                  )}
                </View>

                {couponError ? (
                  <Text style={styles.errorText}>{couponError}</Text>
                ) : appliedCoupon ? (
                  <Text style={styles.successText}>
                    {appliedCoupon.code} applied — {appliedCoupon.message}
                  </Text>
                ) : (
                  <Text style={styles.couponHint}>
                    Enter an active coupon code if you have one.
                  </Text>
                )}
              </View>

              {payError ? (
                <View style={styles.payErrorBox}>
                  <Text style={styles.errorText}>{payError}</Text>
                </View>
              ) : null}
            </ScrollView>
          </KeyboardAvoidingView>

          <View style={styles.footer}>
            <Pressable
              onPress={() => {
                void handlePay();
              }}
              disabled={paying || validatingCoupon}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.payBtn,
                (paying || validatingCoupon) && styles.payBtnDisabled,
                !paying && !validatingCoupon && pressed && styles.pressed,
              ]}
            >
              {paying ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.payBtnText}>
                  Pay {formatInr(finalPaise)} Securely
                </Text>
              )}
            </Pressable>
          </View>
        </>
      )}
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
    height: 36,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  headerCaption: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
    gap: 12,
  },
  errorStateText: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  retryBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
  },
  retryBtnText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 14,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  planTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  planInfo: {
    flex: 1,
    gap: 2,
  },
  planName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  planPrice: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  planValidity: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
  },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  breakdownLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  breakdownValue: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  discountLabel: {
    fontSize: 13,
    color: COLORS.verifiedText,
  },
  discountValue: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.verifiedText,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  totalValue: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  couponTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  couponRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  couponInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  couponInputDisabled: {
    backgroundColor: COLORS.background,
    color: COLORS.textSecondary,
  },
  applyBtn: {
    minWidth: 78,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.noticeBg,
    alignItems: "center",
    justifyContent: "center",
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.accent,
  },
  couponHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  payErrorBox: {
    backgroundColor: COLORS.noticeBg,
    borderWidth: 1,
    borderColor: COLORS.noticeBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 11.5,
    color: COLORS.error,
  },
  successText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.verifiedText,
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingTop: 12,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  payBtn: {
    height: 50,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  payBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  payBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
}); 