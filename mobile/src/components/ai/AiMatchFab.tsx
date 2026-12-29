import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type ViewStyle,
} from "react-native";
import { router } from "expo-router";
import Svg, { Circle, Path } from "react-native-svg";
import { COLORS, RADIUS } from "../../constants/theme";

interface AiMatchFabProps {
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

function SparkleGoldIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M11 2.5C11.4 7.4 13.6 9.6 18.5 10C13.6 10.4 11.4 12.6 11 17.5C10.6 12.6 8.4 10.4 3.5 10C8.4 9.6 10.6 7.4 11 2.5Z"
        fill={COLORS.gold}
      />
      <Circle cx="18" cy="17.5" r="2" fill={COLORS.gold} />
    </Svg>
  );
}

export function AiMatchFab({ style, onPress }: AiMatchFabProps) {
  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    router.push("/(ai-match)/questions");

  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="Open AI Matchmaker"
      style={({ pressed }) => [styles.fab, style, pressed && styles.pressed]}
    >
      <SparkleGoldIcon size={18} />
      <Text style={styles.label}>AI Match</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 16,
    bottom: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    height: 46,
    borderRadius: RADIUS.full,
    shadowColor: "#2B080F",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
  },
  label: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.1,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
});