import { Stack } from "expo-router";
import { COLORS } from "../../src/constants/theme";

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="basic-info" />
      <Stack.Screen name="address" />
      <Stack.Screen name="family-background" />
      <Stack.Screen name="education-career" />
      <Stack.Screen name="photos" />
      <Stack.Screen name="complete" />
    </Stack>
  );
}