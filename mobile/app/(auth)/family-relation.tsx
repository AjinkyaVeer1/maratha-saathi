import { type ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import {
  type ProfileRelation,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type IconName = ComponentProps<typeof Ionicons>["name"];

interface RelationOption {
  id: ProfileRelation;
  label: string;
  icon: IconName;
}

const RELATION_OPTIONS: RelationOption[] = [
  { id: "son", label: "For my Son", icon: "man-outline" },
  { id: "daughter", label: "For my Daughter", icon: "woman-outline" },
  { id: "sibling", label: "For my Sibling", icon: "people-outline" },
  { id: "relative", label: "For my Relative", icon: "people-circle-outline" },
];

export default function FamilyRelationScreen() {
  const setRelation = useOnboardingStore((state) => state.setRelation);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(auth)/select-profile");
    }
  };

  const handleSelect = (relation: ProfileRelation) => {
    setRelation(relation);
    router.push("/(auth)/register");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.container}>
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>Family Managed Profile</Text>
        </View>

        <Text style={styles.title}>
          Who are you creating{"\n"}this profile for?
        </Text>
        <Text style={styles.subtitle}>
          Choose your relationship to the person whose details you&apos;ll
          share.
        </Text>

        <View style={styles.list}>
          {RELATION_OPTIONS.map((option) => (
            <Pressable
              key={option.id}
              onPress={() => handleSelect(option.id)}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.iconCircle}>
                <Ionicons
                  name={option.icon}
                  size={22}
                  color={COLORS.textPrimary}
                />
              </View>

              <Text style={styles.cardLabel}>{option.label}</Text>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textSecondary}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  badge: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.md,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.pillText,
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
  list: {
    gap: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 14,
    shadowColor: "#1F1617",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  cardPressed: {
    backgroundColor: COLORS.cardSelectedBg,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  cardLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
});