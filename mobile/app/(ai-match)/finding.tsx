import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Svg, { Circle, Path } from "react-native-svg";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useAiMatchStore } from "../../src/store/aiMatchStore";
import { useMatchStore } from "../../src/store/matchStore";
import { useOnboardingStore } from "../../src/store/onboardingStore";
import { computeAiMatches } from "../../src/utils/aiMatcher";

const CHECKLIST_STEPS = [
  "Understanding your answers",
  "Searching Aadhar-verified profiles",
  "Comparing Guna Milan and family details",
  "Ranking your best matches",
] as const;

function VennMatchGraphic() {
  return (
    <Svg width={180} height={120} viewBox="0 0 180 120" fill="none">
      <Circle cx="66" cy="60" r="44" fill={COLORS.accent} />
      <Circle cx="114" cy="60" r="44" fill={COLORS.primary} />
      <Path
        d="M 90 23.12 A 44 44 0 0 1 90 96.88 A 44 44 0 0 1 90 23.12 Z"
        fill="#EFC468"
      />
      <Path
        d="M 90 46 Q 91.8 58.2 104 60 Q 91.8 61.8 90 74 Q 88.2 61.8 76 60 Q 88.2 58.2 90 46 Z"
        fill={COLORS.textPrimary}
      />
    </Svg>
  );
}

export default function AiMatchFindingScreen() {
  const [activeStep, setActiveStep] = useState(0);
  const progressAnim = useRef(new Animated.Value(0.18)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const profiles = useMatchStore((state) => state.profiles);
  const userGender = useOnboardingStore((state) => state.basicInfo.gender);
  const preferences = useAiMatchStore((state) => state.preferences);
  const setResults = useAiMatchStore((state) => state.setResults);

  useEffect(() => {
    const ranked = computeAiMatches(profiles, preferences, userGender);
    setResults(ranked);

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 3100,
      useNativeDriver: false,
    }).start();

    const timers = [
      setTimeout(() => setActiveStep(1), 650),
      setTimeout(() => setActiveStep(2), 1450),
      setTimeout(() => setActiveStep(3), 2300),
      setTimeout(() => setActiveStep(4), 3050),
      setTimeout(() => {
        router.replace("/(ai-match)/results");
      }, 3350),
    ];

    return () => {
      pulseLoop.stop();
      timers.forEach((id) => clearTimeout(id));
    };
  }, [profiles, preferences, userGender, setResults, progressAnim, pulseAnim]);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["10%", "100%"],
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.topRow}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.centerContent}>
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <VennMatchGraphic />
        </Animated.View>

        <Text style={styles.title}>Finding your matches</Text>
        <Text style={styles.subtitle}>
          This takes a few seconds. I am looking through verified profiles that
          fit your answers.
        </Text>

        <View style={styles.stepsList}>
          {CHECKLIST_STEPS.map((label, idx) => {
            const done = idx < activeStep;
            const current = idx === activeStep;

            return (
              <View key={label} style={styles.stepRow}>
                {done ? (
                  <View style={styles.statusDone}>
                    <Ionicons
                      name="checkmark"
                      size={14}
                      color={COLORS.verifiedText}
                    />
                  </View>
                ) : current ? (
                  <View style={styles.statusActive}>
                    <View style={styles.statusActiveDot} />
                  </View>
                ) : (
                  <View style={styles.statusPending} />
                )}

                <Text
                  style={[
                    styles.stepLabel,
                    done && styles.stepLabelDone,
                    current && styles.stepLabelActive,
                  ]}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.bottomSection}>
        <View style={styles.track}>
          <Animated.View style={[styles.trackFill, { width: barWidth }]} />
        </View>
        <Text style={styles.privacyNote}>
          Your answers are private and used only to find matches.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const serifFont = Platform.select({ ios: "Georgia", android: "serif" });

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topRow: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
    gap: 14,
  },
  title: {
    fontSize: 27,
    fontWeight: "700",
    fontFamily: serifFont,
    color: COLORS.textPrimary,
    textAlign: "center",
    marginTop: 8,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: "center",
    maxWidth: 300,
    marginBottom: 14,
  },
  stepsList: {
    width: "100%",
    maxWidth: 310,
    gap: 16,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusDone: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.verifiedBg,
    alignItems: "center",
    justifyContent: "center",
  },
  statusActive: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  statusActiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
  },
  statusPending: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#D9CFC8",
    backgroundColor: COLORS.background,
  },
  stepLabel: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.placeholder,
  },
  stepLabelDone: {
    color: COLORS.textPrimary,
    fontWeight: "500",
  },
  stepLabelActive: {
    color: COLORS.textPrimary,
    fontWeight: "700",
  },
  bottomSection: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    gap: 10,
  },
  track: {
    width: "100%",
    height: 4,
    borderRadius: RADIUS.full,
    backgroundColor: "#E5DDD7",
    overflow: "hidden",
  },
  trackFill: {
    height: "100%",
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
  },
  privacyNote: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.85,
  },
});