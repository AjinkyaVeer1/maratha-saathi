import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Svg, { G, Path } from "react-native-svg";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { useAiMatchStore } from "../../src/store/aiMatchStore";
import { useMatchStore } from "../../src/store/matchStore";
import { useOnboardingStore } from "../../src/store/onboardingStore";
import { computeAiMatches } from "../../src/utils/aiMatcher";

const CHECKLIST_STEPS = [
  "Understanding your preferred details",
  "Checking education and job location",
  "Matching community, income, height and diet",
  "Ranking your best matches",
] as const;

function HeartMatchLogo() {
  return (
    <Svg width={116} height={100} viewBox="0 0 120 104" fill="none">
      <G transform="rotate(-6 60 52)">
        <Path
          d="M 60 38 C 66 23, 76 14, 87 17 C 101 20, 107 34, 102 49 C 97 64, 72 78, 60 94 C 48 78, 23 64, 18 49 C 13 34, 19 20, 33 17 C 44 14, 54 23, 60 38 Z"
          fill={COLORS.heart}
        />
      </G>
    </Svg>
  );
}

export default function AiMatchFindingScreen() {
  const [activeStep, setActiveStep] = useState(0);
  const progressAnim = useRef(new Animated.Value(0.18)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const profiles = useMatchStore((state) => state.profiles);
  const onboardingGender = useOnboardingStore(
    (state) => state.basicInfo.gender
  );
  const { gender: profileGender } = useProfile();
  const effectiveGender = onboardingGender || profileGender || "";

  const preferences = useAiMatchStore((state) => state.preferences);
  const setResults = useAiMatchStore((state) => state.setResults);

  useEffect(() => {
    const ranked = computeAiMatches(profiles, preferences, effectiveGender);
    setResults(ranked);

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 640,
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
  }, [profiles, preferences, effectiveGender, setResults, progressAnim, pulseAnim]);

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
          <HeartMatchLogo />
        </Animated.View>

        <Text style={styles.title}>Finding your matches</Text>
        <Text style={styles.subtitle}>
          This takes a few seconds. I am checking profiles against the details
          you shared.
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
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
    textAlign: "center",
    marginTop: 8,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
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
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.placeholder,
  },
  stepLabelDone: {
    color: COLORS.textPrimary,
    fontWeight: "500",
  },
  stepLabelActive: {
    color: COLORS.textPrimary,
    fontWeight: "600",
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
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.85,
  },
});