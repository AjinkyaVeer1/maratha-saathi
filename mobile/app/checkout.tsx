import { useState } from "react";
import {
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
import { PLAN_OPTIONS, useMatchStore } from "../src/store/matchStore";

const VALID_PREVIEW_COUPONS = new Set(["MARATHA01", "MARATTHA01", "MARATHA10"]);

export default function CheckoutScreen() {
  const params = useLocalSearchParams<{ planId?: string }>();
  const selectPlan = useMatchStore((state) => state.selectPlan);

  const selectedPlan =
    PLAN_OPTIONS.find((item) => item.id === params.planId && item.id !== "free") ??
    PLAN_OPTIONS[1]; // Defaults to Silver

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState("");

  const subtotal = selectedPlan.price;
  const discount = appliedCoupon ? Number((subtotal * 0.1).toFixed(2)) : 0;
  const taxableAmount = subtotal - discount;
  const gst = Number((taxableAmount * 0.18).toFixed(2));
  const total = Number((taxableAmount + gst).toFixed(2));

  const handleApplyCoupon = () => {
    const normalized = couponInput.trim().toUpperCase();
    if (!normalized) {
      setCouponError("Enter a coupon code.");
      return;
    }

    if (VALID_PREVIEW_COUPONS.has(normalized)) {
      setAppliedCoupon(normalized);
      setCouponError("");
      return;
    }

    setCouponError("Invalid code. Try MARATHA01 for 10% off preview.");
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
  };

  const handlePay = () => {
    // TODO: integrate Razorpay / payment gateway order verification
    selectPlan(selectedPlan.id);
    Alert.alert(
      `${selectedPlan.name} Activated`,
      `Payment preview of ₹${total.toFixed(2)} completed. Paid photos and plan benefits are now unlocked.`,
      [
        {
          text: "Go to Profile",
          onPress: () => router.replace("/(tabs)/profile"),
        },
      ]
    );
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
                <Text style={styles.planName}>{selectedPlan.name}</Text>
                <Text style={styles.planPrice}>₹ {selectedPlan.price}</Text>
                <Text style={styles.planValidity}>
                  {selectedPlan.validityLabel}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Subtotal</Text>
              <Text style={styles.breakdownValue}>₹{subtotal.toFixed(2)}</Text>
            </View>

            {appliedCoupon ? (
              <View style={styles.breakdownRow}>
                <Text style={styles.discountLabel}>
                  Coupon ({appliedCoupon} • 10% off)
                </Text>
                <Text style={styles.discountValue}>
                  -₹{discount.toFixed(2)}
                </Text>
              </View>
            ) : null}

            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>GST (18%)</Text>
              <Text style={styles.breakdownValue}>₹{gst.toFixed(2)}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.breakdownRow}>
              <Text style={styles.totalLabel}>Total Payable</Text>
              <Text style={styles.totalValue}>₹{total.toFixed(2)}</Text>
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
                editable={!appliedCoupon}
                autoCapitalize="characters"
                placeholder="e.g. MARATHA01"
                placeholderTextColor={COLORS.placeholder}
                style={[
                  styles.couponInput,
                  appliedCoupon && styles.couponInputDisabled,
                ]}
              />

              {appliedCoupon ? (
                <Pressable
                  onPress={handleRemoveCoupon}
                  style={({ pressed }) => [
                    styles.applyBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.applyBtnText}>Remove</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleApplyCoupon}
                  style={({ pressed }) => [
                    styles.applyBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.applyBtnText}>Apply</Text>
                </Pressable>
              )}
            </View>

            {couponError ? (
              <Text style={styles.errorText}>{couponError}</Text>
            ) : appliedCoupon ? (
              <Text style={styles.successText}>
                {appliedCoupon} applied — 10% discount included.
              </Text>
            ) : (
              <Text style={styles.couponHint}>
                Use code for 10% off on your first subscription.
              </Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <Pressable
          onPress={handlePay}
          accessibilityRole="button"
          style={({ pressed }) => [styles.payBtn, pressed && styles.pressed]}
        >
          <Text style={styles.payBtnText}>
            Pay ₹{total.toFixed(2)} Securely
          </Text>
        </Pressable>
      </View>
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
    height: 44,
    paddingHorizontal: 18,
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
  errorText: {
    fontSize: 11,
    color: COLORS.error,
  },
  successText: {
    fontSize: 11,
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
  payBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});