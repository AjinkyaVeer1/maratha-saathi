import { type ComponentType, useRef, useState } from "react";
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { SvgProps } from "react-native-svg";
import Feature1 from "../../assets/images/feature-1.svg";
import Feature2 from "../../assets/images/feature-2.svg";
import Feature3 from "../../assets/images/feature-3.svg";
import Feature4 from "../../assets/images/feature-4.svg";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";

interface FeatureSlide {
  id: string;
  badge: string;
  title: string;
  description: string;
  Illustration: ComponentType<SvgProps>;
}

const SLIDES: FeatureSlide[] = [
  {
    id: "managed",
    badge: "Self or Family Managed",
    title: "Your Profile, Your Way",
    description:
      "Choose who manages your profile—you alone, or together with your parents. Both paths are equally respected on Maratha Saathi.",
    Illustration: Feature1,
  },
  {
    id: "verified",
    badge: "Trust & Community Safety",
    title: "Verified Profiles Only",
    description:
      "Government ID verification, phone authentication, and manual review ensure you only see genuine Maratha community profiles.",
    Illustration: Feature2,
  },
  {
    id: "ai-matches",
    badge: "AI-Powered Matchmaking",
    title: "AI-Powered Matches",
    description:
      "Our AI helps you discover profiles based on your preferences, interests, values, and compatibility, making your search for a life partner meaningful.",
    Illustration: Feature3,
  },
  {
    id: "chat",
    badge: "Chat With Matches",
    title: "Start a Conversation",
    description:
      "Chat with your matches, get to know each other, share your interests, and build a meaningful connection with confidence.",
    Illustration: Feature4,
  },
];

export default function WelcomeOnboardingScreen() {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<FeatureSlide>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const isFirstSlide = currentIndex === 0;
  const isLastSlide = currentIndex === SLIDES.length - 1;

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    listRef.current?.scrollToOffset({
      offset: index * width,
      animated: true,
    });
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      goToSlide(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (isLastSlide) {
      router.replace("/(auth)/select-profile");
      return;
    }
    goToSlide(currentIndex + 1);
  };

  const handleSkip = () => {
    router.replace("/(auth)/select-profile");
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const nextIndex = Math.round(e.nativeEvent.contentOffset.x / width);
    if (
      nextIndex >= 0 &&
      nextIndex < SLIDES.length &&
      nextIndex !== currentIndex
    ) {
      setCurrentIndex(nextIndex);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        {!isFirstSlide ? (
          <Pressable
            onPress={handleBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Previous feature"
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.backPlaceholder} />
        )}

        <Pressable
          onPress={handleSkip}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Skip introduction"
          style={({ pressed }) => [
            styles.skipButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onMomentumScrollEnd={handleScrollEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        style={styles.list}
        renderItem={({ item }) => {
          const Illustration = item.Illustration;
          return (
            <View style={[styles.slide, { width }]}>
              <View style={styles.illustrationWrap}>
                <Illustration width="100%" height="100%" />
              </View>

              <View style={styles.content}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.badge}</Text>
                </View>

                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.description}>{item.description}</Text>
              </View>
            </View>
          );
        }}
      />

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((slide, index) => {
            const active = index === currentIndex;
            return (
              <View
                key={slide.id}
                style={[styles.dot, active ? styles.dotActive : styles.dotInactive]}
              />
            );
          })}
        </View>

        <Pressable
          onPress={handleNext}
          accessibilityRole="button"
          accessibilityLabel={
            isLastSlide ? "Continue to login" : "Next feature"
          }
          style={({ pressed }) => [
            styles.nextButton,
            pressed && styles.nextButtonPressed,
          ]}
        >
          <Text style={styles.nextText}>Next</Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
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
  topBar: {
    height: 44,
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 32,
    height: 32,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  backPlaceholder: {
    width: 32,
    height: 32,
  },
  skipButton: {
    height: 32,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  skipText: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.6,
  },
  list: {
    flex: 1,
  },
  slide: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: "center",
  },
  illustrationWrap: {
    flex: 1,
    maxHeight: 340,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: SPACING.md,
  },
  content: {
    alignItems: "flex-start",
    paddingBottom: SPACING.lg,
  },
  badge: {
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginBottom: 14,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.pillText,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: SPACING.xl,
  },
  dot: {
    height: 6,
    borderRadius: RADIUS.full,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.dotActive,
  },
  dotInactive: {
    width: 6,
    backgroundColor: COLORS.dotInactive,
  },
  nextButton: {
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  nextButtonPressed: {
    opacity: 0.88,
  },
  nextText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});