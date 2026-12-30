import { useEffect } from "react";
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { COLORS } from "../src/constants/theme";
import { ProfileProvider } from "../src/context/ProfileContext";
import { useAuthStore } from "../src/store/authStore";

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();

  const hydrate = useAuthStore((s) => s.hydrate);
  const hydrated = useAuthStore((s) => s.hydrated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const authError = useAuthStore((s) => s.error);
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated || (token && !user && authError)) return;

    const segs = segments as string[];
    const topGroup = segs[0];
    const secondSegment = segs[1];

    // Leave the splash screen (app/index.tsx) to handle the initial route decision
    if (!topGroup) return;

    const inAuth = topGroup === "(auth)";
    const inOnboarding = topGroup === "(onboarding)";
    const isPublicDoc =
      topGroup === "profile" &&
      (secondSegment === "terms" ||
        secondSegment === "privacy-policy" ||
        secondSegment === "help-support");

    const isAuthenticated = Boolean(token && user);

    if (!isAuthenticated) {
      if (!inAuth && !isPublicDoc) {
        router.replace("/(auth)/welcome");
      }
      return;
    }

    if (!user?.onboardingCompleted) {
      if (!inOnboarding && !isPublicDoc) {
        router.replace("/(onboarding)/basic-info");
      }
      return;
    }

    // Already-onboarded users leave (auth), but may revisit (onboarding)/* to fill missing fields
    if (inAuth) {
      router.replace("/(tabs)/home");
    }
  }, [hydrated, token, user, authError, segments, router]);

  useEffect(() => {
    if (hydrated && token && !user && authError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [hydrated, token, user, authError]);

  if (hydrated && token && !user && authError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Could not connect to server</Text>
        <Text style={styles.errorMessage}>{authError}</Text>
        <Pressable
          style={styles.retryButton}
          onPress={() => {
            void hydrate();
          }}
          disabled={isLoading}
        >
          <Text style={styles.retryText}>
            {isLoading ? "Retrying..." : "Retry"}
          </Text>
        </Pressable>
        <Pressable
          style={styles.logoutButton}
          onPress={() => {
            void logout();
          }}
          disabled={isLoading}
        >
          <Text style={styles.logoutText}>Log in again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
      }}
    />
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ProfileProvider>
        <StatusBar barStyle="dark-content" />
        <RootNavigator />
      </ProfileProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 8,
    textAlign: "center",
  },
  errorMessage: {
    fontSize: 14,
    color: "#4B5563",
    textAlign: "center",
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: "#111827",
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 10,
    marginBottom: 12,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  logoutButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  logoutText: {
    color: "#4B5563",
    fontSize: 14,
    fontWeight: "500",
  },
});