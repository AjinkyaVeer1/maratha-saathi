import { type ComponentProps } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import {
  type ManagedBy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type IconName = ComponentProps<typeof Ionicons>["name"];

interface RoleOption {
  id: ManagedBy;
  title: string;
  description: string;
  icon: IconName;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "self",
    title: "I am managing myself",
    description:
      "You control your profile, connect requests, and search preference on your own.",
    icon: "person-outline",
  },
  {
    id: "family",
    title: "Family is going to manage",
    description:
      "Parents or relatives create and manage the profile on your behalf with family access control.",
    icon: "people-outline",
  },
];

export default function SelectProfileScreen() {
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const setManagedBy = useOnboardingStore((state) => state.setManagedBy);

  const canContinue = managedBy !== null;

  const handleNext = () => {
    if (!canContinue) return;
    if (managedBy === "family") {
      router.push("/(auth)/family-relation");
    } else {
      router.push("/(auth)/register");
    }
  };

  const handleLogin = () => {
    router.push("/(auth)/login");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Who is managing this{"\n"}profile?</Text>
          <Text style={styles.subtitle}>
            You can change this anytime from settings.
          </Text>
        </View>

        <View
          style={styles.cardsGroup}
          accessibilityRole="radiogroup"
          accessibilityLabel="Who is managing this profile"
        >
          {ROLE_OPTIONS.map((option) => {
            const isSelected = managedBy === option.id;

            return (
              <Pressable
                key={option.id}
                onPress={() => setManagedBy(option.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                style={({ pressed }) => [
                  styles.card,
                  isSelected ? styles.cardSelected : styles.cardDefault,
                  pressed && styles.cardPressed,
                ]}
              >
                <View
                  style={[
                    styles.iconBox,
                    isSelected ? styles.iconBoxSelected : styles.iconBoxDefault,
                  ]}
                >
                  <Ionicons
                    name={option.icon}
                    size={22}
                    color={COLORS.textPrimary}
                  />
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTitle}>{option.title}</Text>

                    <View
                      style={[
                        styles.radioOuter,
                        isSelected
                          ? styles.radioOuterSelected
                          : styles.radioOuterDefault,
                      ]}
                    >
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                  </View>

                  <Text style={styles.cardDescription}>
                    {option.description}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.footer}>
          <Text style={styles.disclaimer}>
            By continuing, you agree to our{" "}
            <Text
              accessibilityRole="link"
              onPress={() => router.push("/profile/terms")}
              style={styles.termsLink}
            >
              Terms of Service
            </Text>
            . Profiles are only visible to verified Maratha community members.
          </Text>

          <Pressable
            onPress={handleNext}
            disabled={!canContinue}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canContinue }}
            accessibilityLabel="Next"
            style={({ pressed }) => [
              styles.nextButton,
              canContinue ? styles.nextButtonEnabled : styles.nextButtonDisabled,
              canContinue && pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.nextButtonText}>Next</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={handleLogin}
            accessibilityRole="button"
            accessibilityLabel="Already Have An Account"
            style={({ pressed }) => [
              styles.loginButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.loginButtonText}>Already Have An Account</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
  },
  header: {
    marginBottom: SPACING.lg,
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
  },
  cardsGroup: {
    gap: 14,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: RADIUS.lg,
    padding: 16,
    gap: 12,
  },
  cardDefault: {
    backgroundColor: COLORS.surface,
    shadowColor: "#1F1617",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  cardSelected: {
    backgroundColor: COLORS.cardSelectedBg,
  },
  cardPressed: {
    opacity: 0.9,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxDefault: {
    backgroundColor: COLORS.iconBoxBg,
  },
  iconBoxSelected: {
    backgroundColor: COLORS.surface,
  },
  cardBody: {
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    paddingRight: 20,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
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
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.accent,
  },
  footer: {
    marginTop: "auto",
    paddingTop: SPACING.xl,
  },
  disclaimer: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.textSecondary,
    textAlign: "center",
    paddingHorizontal: SPACING.sm,
    marginBottom: SPACING.md,
  },
  termsLink: {
    color: COLORS.accent,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  nextButton: {
    height: 52,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 12,
  },
  nextButtonEnabled: {
    backgroundColor: COLORS.accent,
  },
  nextButtonDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  nextButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  loginButton: {
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1F1617",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  loginButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  buttonPressed: {
    opacity: 0.85,
  },
});