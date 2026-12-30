import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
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
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/home");
    }
  };

  return (
    <View style={styles.header}>
      {showBack ? (
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
      ) : (
        <View style={styles.backPlaceholder} />
      )}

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
  primaryLoading?: boolean;
  secondaryLabel?: string;
  secondaryVariant?: "link" | "button";
  secondaryDisabled?: boolean;
  onSecondaryPress?: () => void;
}

export function StepFooter({
  primaryLabel = "Save & Continue",
  onPrimaryPress,
  primaryDisabled = false,
  primaryLoading = false,
  secondaryLabel,
  secondaryVariant = "link",
  secondaryDisabled = false,
  onSecondaryPress,
}: StepFooterProps) {
  const lockPrimary = primaryDisabled || primaryLoading;
  const lockSecondary = secondaryDisabled || primaryLoading;

  return (
    <View style={styles.footer}>
      <Pressable
        onPress={onPrimaryPress}
        disabled={lockPrimary}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.primaryBtn,
          lockPrimary && styles.primaryBtnDisabled,
          !lockPrimary && pressed && styles.pressed,
        ]}
      >
        {primaryLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.primaryBtnText}>{primaryLabel}</Text>
        )}
      </Pressable>

      {secondaryLabel && onSecondaryPress ? (
        <Pressable
          onPress={onSecondaryPress}
          disabled={lockSecondary}
          accessibilityRole="button"
          style={({ pressed }) => [
            secondaryVariant === "button"
              ? styles.secondaryBtn
              : styles.secondaryLink,
            lockSecondary && styles.secondaryDisabled,
            !lockSecondary && pressed && styles.pressed,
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
  secondaryDisabled: {
    opacity: 0.55,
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