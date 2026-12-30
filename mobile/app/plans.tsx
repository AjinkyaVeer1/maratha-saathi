import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../src/constants/theme";
import { paymentService } from "../src/services/payment.service";
import { useAuthStore } from "../src/store/authStore";
import {
  type MembershipPlanId,
  type PlanConfig,
  PLAN_OPTIONS,
  useMatchStore,
} from "../src/store/matchStore";

function formatDurationLabel(days: number): {
  durationMonths: number;
  durationLabel: string;
  validityLabel: string;
} {
  if (days <= 0) {
    return {
      durationMonths: 0,
      durationLabel: "forever",
      validityLabel: "Free forever",
    };
  }
  if (days === 180) {
    return {
      durationMonths: 6,
      durationLabel: "6 months",
      validityLabel: "Valid for 6 months",
    };
  }
  if (days === 365) {
    return {
      durationMonths: 12,
      durationLabel: "12 months",
      validityLabel: "Valid for 12 months",
    };
  }
  const approxMonths = Math.max(1, Math.round(days / 30));
  return {
    durationMonths: approxMonths,
    durationLabel: `${days} days`,
    validityLabel: `Valid for ${days} days`,
  };
}

export default function UpgradePlanScreen() {
  const authUser = useAuthStore((state) => state.user);
  const storeActivePlan = useMatchStore((state) => state.activePlan);

  const activePlan: MembershipPlanId = authUser
    ? authUser.plan === "Gold"
      ? "gold"
      : authUser.plan === "Silver"
        ? "silver"
        : "free"
    : storeActivePlan;

  const [plans, setPlans] = useState<PlanConfig[]>(PLAN_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<
    Exclude<MembershipPlanId, "free">
  >(activePlan === "gold" ? "gold" : "silver");

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await paymentService.getPlans();
      if (res.plans.length > 0) {
        const mapped: PlanConfig[] = res.plans.map((p) => {
          const id = p.code.toLowerCase() as MembershipPlanId;
          const fallback = PLAN_OPTIONS.find((item) => item.id === id);
          const duration = formatDurationLabel(p.durationDays);
          return {
            id,
            name: id === "free" ? "Free Plan" : p.code,
            price: p.priceInr,
            durationMonths: duration.durationMonths,
            durationLabel: duration.durationLabel,
            validityLabel: duration.validityLabel,
            badge:
              id === "silver"
                ? "Most Popular"
                : id === "gold"
                  ? "Best Value"
                  : undefined,
            features:
              p.features.length > 0 ? p.features : (fallback?.features ?? []),
          };
        });
        setPlans(mapped);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not refresh live plan prices."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadPlans();
    }, [loadPlans])
  );

  const freePlan = plans.find((p) => p.id === "free") ?? PLAN_OPTIONS[0];
  const silverPlan = plans.find((p) => p.id === "silver") ?? PLAN_OPTIONS[1];
  const goldPlan = plans.find((p) => p.id === "gold") ?? PLAN_OPTIONS[2];
  const chosenConfig = selectedPlan === "gold" ? goldPlan : silverPlan;

  const handleContinue = () => {
    router.push({
      pathname: "/checkout",
      params: { planId: selectedPlan },
    });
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
        <Text style={styles.title}>Upgrade Plan</Text>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={COLORS.accent}
            style={styles.headerLoader}
          />
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              onPress={() => {
                void loadPlans();
              }}
              hitSlop={8}
            >
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Free Plan Card */}
        <View style={styles.freeCard}>
          <View style={styles.cardTopRow}>
            <Text style={styles.freeTitle}>{freePlan.name}</Text>
            {activePlan === "free" ? (
              <View style={styles.currentPill}>
                <Text style={styles.currentPillText}>Current</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.featuresList}>
            {freePlan.features.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <View style={styles.freeCheckCircle}>
                  <Ionicons
                    name="checkmark"
                    size={12}
                    color={COLORS.verifiedText}
                  />
                </View>
                <Text style={styles.featureTextDark}>{feature}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Silver Plan Card */}
        <Pressable
          onPress={() => setSelectedPlan("silver")}
          accessibilityRole="radio"
          accessibilityState={{ checked: selectedPlan === "silver" }}
          style={({ pressed }) => [
            styles.silverCard,
            selectedPlan === "silver" && styles.silverCardSelected,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.paidHeaderRow}>
            <View style={styles.silverIconCircle}>
              <MaterialCommunityIcons
                name="crown-outline"
                size={24}
                color={COLORS.textPrimary}
              />
            </View>

            <View style={styles.paidHeaderInfo}>
              <View style={styles.cardTopRow}>
                <Text style={styles.silverTitle}>{silverPlan.name}</Text>
                {activePlan === "silver" ? (
                  <View style={styles.currentPill}>
                    <Text style={styles.currentPillText}>Current</Text>
                  </View>
                ) : silverPlan.badge ? (
                  <View style={styles.popularPill}>
                    <Text style={styles.popularPillText}>
                      {silverPlan.badge}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.priceRow}>
                <Text style={styles.priceDark}>₹ {silverPlan.price}</Text>
                <Text style={styles.durationDark}>
                  / {silverPlan.durationLabel}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.featuresList}>
            {silverPlan.features.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <View style={styles.silverCheckCircle}>
                  <Ionicons name="checkmark" size={12} color={COLORS.accent} />
                </View>
                <Text style={styles.featureTextDark}>{feature}</Text>
              </View>
            ))}
          </View>
        </Pressable>

        {/* Gold Plan Card */}
        <Pressable
          onPress={() => setSelectedPlan("gold")}
          accessibilityRole="radio"
          accessibilityState={{ checked: selectedPlan === "gold" }}
          style={({ pressed }) => [
            styles.goldCard,
            selectedPlan === "gold" && styles.goldCardSelected,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.paidHeaderRow}>
            <View style={styles.goldIconCircle}>
              <MaterialCommunityIcons
                name="crown-outline"
                size={24}
                color={COLORS.gold}
              />
            </View>

            <View style={styles.paidHeaderInfo}>
              <View style={styles.cardTopRow}>
                <Text style={styles.goldTitle}>{goldPlan.name}</Text>
                {activePlan === "gold" ? (
                  <View style={styles.bestValuePill}>
                    <Text style={styles.bestValueText}>Current</Text>
                  </View>
                ) : goldPlan.badge ? (
                  <View style={styles.bestValuePill}>
                    <Text style={styles.bestValueText}>{goldPlan.badge}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.priceRow}>
                <Text style={styles.priceLight}>₹ {goldPlan.price}</Text>
                <Text style={styles.durationLight}>
                  / {goldPlan.durationLabel}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.featuresList}>
            {goldPlan.features.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <View style={styles.goldCheckCircle}>
                  <Ionicons name="checkmark" size={12} color={COLORS.gold} />
                </View>
                <Text style={styles.featureTextLight}>{feature}</Text>
              </View>
            ))}
          </View>
        </Pressable>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={handleContinue}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.continueBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.continueBtnText}>
            Continue with {chosenConfig.name} - ₹{chosenConfig.price}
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
    flex: 1,
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  headerLoader: {
    marginLeft: 8,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.noticeBg,
    borderWidth: 1,
    borderColor: COLORS.noticeBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
  },
  retryText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.accent,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 14,
  },
  freeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  freeTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  currentPill: {
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  currentPillText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.pillText,
  },
  silverCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
  },
  silverCardSelected: {
    borderColor: COLORS.accent,
    borderWidth: 1.5,
  },
  goldCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    padding: 16,
    gap: 14,
  },
  goldCardSelected: {
    borderColor: COLORS.gold,
    borderWidth: 2,
  },
  paidHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  paidHeaderInfo: {
    flex: 1,
    gap: 2,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  silverIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  goldIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.maroonIconBg,
    alignItems: "center",
    justifyContent: "center",
  },
  silverTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  goldTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.gold,
  },
  popularPill: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  popularPillText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  bestValuePill: {
    backgroundColor: COLORS.gold,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  bestValueText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#22180C",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  priceDark: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  durationDark: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  priceLight: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  durationLight: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
  },
  featuresList: {
    gap: 9,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  freeCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.verifiedBg,
    alignItems: "center",
    justifyContent: "center",
  },
  silverCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.pillBg,
    alignItems: "center",
    justifyContent: "center",
  },
  goldCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.maroonCheckBg,
    alignItems: "center",
    justifyContent: "center",
  },
  featureTextDark: {
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  featureTextLight: {
    fontSize: 12,
    color: "rgba(255,255,255,0.92)",
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingTop: 12,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  continueBtn: {
    height: 50,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});