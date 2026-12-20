import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";

interface StepHeaderProps {
  step: number;
  totalSteps?: number;
  showBack?: boolean;
}

export function StepHeader({
  step,
  totalSteps = 6,
  showBack = true,
}: StepHeaderProps) {
  return (
    <View style={styles.header}>
      {showBack ? (
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
      ) : null}

      <View style={styles.stepPill}>
        <Text style={styles.stepPillText}>
          Step {step} of {totalSteps}
        </Text>
      </View>
    </View>
  );
}

interface StepFooterProps {
  primaryLabel?: string;
  onPrimaryPress: () => void;
  primaryDisabled?: boolean;
  secondaryLabel?: string;
  secondaryVariant?: "link" | "button";
  onSecondaryPress?: () => void;
}

export function StepFooter({
  primaryLabel = "Save & Continue",
  onPrimaryPress,
  primaryDisabled = false,
  secondaryLabel,
  secondaryVariant = "link",
  onSecondaryPress,
}: StepFooterProps) {
  return (
    <View style={styles.footer}>
      <Pressable
        onPress={onPrimaryPress}
        disabled={primaryDisabled}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.primaryBtn,
          primaryDisabled && styles.primaryBtnDisabled,
          !primaryDisabled && pressed && styles.pressed,
        ]}
      >
        <Text style={styles.primaryBtnText}>{primaryLabel}</Text>
      </Pressable>

      {secondaryLabel && onSecondaryPress ? (
        <Pressable
          onPress={onSecondaryPress}
          accessibilityRole="button"
          style={({ pressed }) => [
            secondaryVariant === "button"
              ? styles.secondaryBtn
              : styles.secondaryLink,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.secondaryText}>{secondaryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  backPlaceholder: {
    width: 32,
    height: 32,
  },
  stepPill: {
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.pillText,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 12,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
    gap: 10,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  secondaryBtn: {
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryLink: {
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  pressed: {
    opacity: 0.8,
  },
});