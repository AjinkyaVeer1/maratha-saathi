import { useCallback, useEffect, useRef } from "react";
import {
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import { router } from "expo-router";
import { SplashBrandLogo } from "../src/components/ui/SplashBrandLogo";
import { COLORS, SPACING } from "../src/constants/theme";
import { useAuthStore } from "../src/store/authStore";

const ENGLISH_HOLD_MS = 1200;
const MARATHI_HOLD_MS = 1000;
const NEXT_ROUTE = "/(auth)/welcome" as const;

export default function IndexScreen() {
  const { width } = useWindowDimensions();
  const logoWidth = Math.min(Math.round(width * 0.72), 280);
  const hydrated = useAuthStore((s) => s.hydrated);

  const didHideSplashRef = useRef(false);
  const hasNavigatedRef = useRef(false);
  const pendingNavRef = useRef(false);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideNativeSplash = useCallback(() => {
    if (didHideSplashRef.current) return;
    didHideSplashRef.current = true;
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const clearNavTimer = useCallback(() => {
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
  }, []);

  const navigateNext = useCallback(() => {
    if (hasNavigatedRef.current) return;

    const { hydrated: isHydrated, token, user, error } = useAuthStore.getState();
    if (!isHydrated) {
      pendingNavRef.current = true;
      return;
    }

    // Let _layout.tsx show the Retry / Log in again screen without leaving the saved token behind
    if (token && !user && error) {
      return;
    }

    hasNavigatedRef.current = true;
    pendingNavRef.current = false;
    clearNavTimer();

    if (token && user) {
      router.replace(
        user.onboardingCompleted
          ? "/(tabs)/home"
          : "/(onboarding)/basic-info"
      );
      return;
    }

    router.replace(NEXT_ROUTE);
  }, [clearNavTimer]);

  const handleTransitionComplete = useCallback(() => {
    if (hasNavigatedRef.current) return;
    clearNavTimer();
    navTimerRef.current = setTimeout(navigateNext, MARATHI_HOLD_MS);
  }, [clearNavTimer, navigateNext]);

  useEffect(() => {
    if (hydrated && pendingNavRef.current) {
      navigateNext();
    }
  }, [hydrated, navigateNext]);

  useEffect(() => {
    const fallbackTimer = setTimeout(hideNativeSplash, 150);
    return () => {
      clearTimeout(fallbackTimer);
      clearNavTimer();
    };
  }, [hideNativeSplash, clearNavTimer]);

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom"]}
      onLayout={hideNativeSplash}
    >
      <Pressable
        onPress={navigateNext}
        accessibilityRole="button"
        accessibilityLabel="Continue"
        style={styles.touchArea}
      >
        <View style={styles.logoWrap}>
          <SplashBrandLogo
            mode="animated"
            width={logoWidth}
            englishHoldMs={ENGLISH_HOLD_MS}
            onTransitionComplete={handleTransitionComplete}
          />
        </View>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  touchArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
  },
  logoWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
});