import { Stack } from "expo-router";
import { COLORS } from "../../src/constants/theme";

export default function ProfileStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="edit" />
      <Stack.Screen name="about" />
      <Stack.Screen name="address" />
      <Stack.Screen name="family" />
      <Stack.Screen name="education" />
      <Stack.Screen name="manage-photos" />
      <Stack.Screen name="id-verification" />
      <Stack.Screen name="id-submitted" />
      <Stack.Screen name="help-support" />
      <Stack.Screen name="delete-profile" />
      <Stack.Screen name="privacy-policy" />
      <Stack.Screen name="terms" />
    </Stack>
  );
}