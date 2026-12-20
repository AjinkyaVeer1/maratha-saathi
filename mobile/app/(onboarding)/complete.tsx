import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Svg, { Circle, Path } from "react-native-svg";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import {
  getProfileCompletion,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

function ConfettiConeIcon() {
  return (
    <Svg width={68} height={68} viewBox="0 0 64 64" fill="none">
      <Path
        d="M12 52 L23 23 L41 41 Z"
        stroke={COLORS.accent}
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M32 24 C36 19, 34 14, 39 10"
        stroke={COLORS.accent}
        strokeWidth={3.4}
        strokeLinecap="round"
      />
      <Path
        d="M40 31 C45 27, 48 30, 53 25"
        stroke={COLORS.accent}
        strokeWidth={3.4}
        strokeLinecap="round"
      />
      <Path
        d="M25 18 C25 14, 22 12, 23 8"
        stroke={COLORS.accent}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path
        d="M44 39 C48 38, 51 40, 54 38"
        stroke={COLORS.accent}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function SadFaceIcon() {
  return (
    <Svg width={68} height={68} viewBox="0 0 64 64" fill="none">
      <Circle
        cx={32}
        cy={32}
        r={24}
        stroke={COLORS.accent}
        strokeWidth={3.8}
      />
      <Circle cx={24} cy={27} r={2.8} fill={COLORS.accent} />
      <Circle cx={40} cy={27} r={2.8} fill={COLORS.accent} />
      <Path
        d="M22 43 C25.5 36.5, 38.5 36.5, 42 43"
        stroke={COLORS.accent}
        strokeWidth={3.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function ProfileCompletionScreen() {
  const basicInfo = useOnboardingStore((state) => state.basicInfo);
  const address = useOnboardingStore((state) => state.address);
  const family = useOnboardingStore((state) => state.family);
  const education = useOnboardingStore((state) => state.education);
  const photos = useOnboardingStore((state) => state.photos);
  const idType = useOnboardingStore((state) => state.idType);
  const idNumber = useOnboardingStore((state) => state.idNumber);
  const idDocument = useOnboardingStore((state) => state.idDocument);

  const completion = getProfileCompletion({
    basicInfo,
    address,
    family,
    education,
    photos,
    idType,
    idNumber,
    idDocument,
  });

  const handleExploreMatches = () => {
    router.replace("/(tabs)/home");
  };

  const handleCompleteProfile = () => {
    router.push(completion.firstIncompleteRoute);
  };

  if (!completion.isComplete) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.centerContent}>
          <SadFaceIcon />

          <Text style={styles.title}>Your Profile Is Incomplete</Text>
          <Text style={styles.subtitle}>
            Complete your profile to get perfect matches
          </Text>
        </View>

        <View style={styles.footer}>
          <Pressable
            onPress={handleCompleteProfile}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.primaryBtnText}>Complete Profile</Text>
          </Pressable>

          <Pressable
            onPress={handleExploreMatches}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.secondaryLink,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryLinkText}>Explore Matches</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.centerContent}>
        <ConfettiConeIcon />

        <Text style={styles.title}>Profile created{"\n"}successfully</Text>
        <Text style={styles.subtitle}>
          Our team will carefully review your information.
        </Text>

        <View style={styles.noticeBox}>
          <Ionicons
            name="shield-outline"
            size={18}
            color={COLORS.accent}
            style={styles.noticeIcon}
          />
          <Text style={styles.noticeText}>
            Note: Your ID will be manually reviewed by the Maratha Saathi team.
            You&apos;ll be notified once verification is complete.
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={handleExploreMatches}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryBtnText}>Explore Matches</Text>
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
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
  },
  title: {
    fontSize: 26,
    lineHeight: 33,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
    letterSpacing: -0.3,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: "center",
    paddingHorizontal: SPACING.sm,
  },
  noticeBox: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: COLORS.noticeBg,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
    marginTop: SPACING.xl,
  },
  noticeIcon: {
    marginTop: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    gap: 10,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  secondaryLink: {
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryLinkText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  pressed: {
    opacity: 0.85,
  },
});