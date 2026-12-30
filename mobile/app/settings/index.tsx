import { type ComponentProps } from "react";
import {
  Alert,
  Platform,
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
import { useAuth } from "../../src/hooks/useAuth";
import { useMatchStore } from "../../src/store/matchStore";

type IconName = ComponentProps<typeof Ionicons>["name"];

interface SettingsRowItem {
  label: string;
  description?: string;
  icon: IconName;
  onPress: () => void;
}

function SettingsSection({
  title,
  items,
}: {
  title: string;
  items: SettingsRowItem[];
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.menuCard}>
        {items.map((item, index) => (
          <Pressable
            key={item.label}
            onPress={item.onPress}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            style={({ pressed }) => [
              styles.menuRow,
              index < items.length - 1 && styles.menuDivider,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.iconCircle}>
              <Ionicons name={item.icon} size={18} color={COLORS.textPrimary} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowLabel}>{item.label}</Text>
              {item.description ? (
                <Text style={styles.rowDesc}>{item.description}</Text>
              ) : null}
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function SettingsIndexScreen() {
  const { logout } = useAuth();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  };

  const performLogout = async () => {
    useMatchStore.getState().reset();
    await logout();
    router.replace("/(auth)/select-profile");
  };

  const handleLogout = () => {
    if (Platform.OS === "web") {
      const confirmFn = (globalThis as { confirm?: (msg: string) => boolean })
        .confirm;
      if (!confirmFn || confirmFn("Are you sure you want to log out?")) {
        void performLogout();
      }
      return;
    }

    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => {
          void performLogout();
        },
      },
    ]);
  };

  const accountItems: SettingsRowItem[] = [
    {
      label: "Account",
      description: "Member details, plan status, and who manages this profile",
      icon: "person-outline",
      onPress: () => router.push("/settings/account"),
    },
    {
      label: "Privacy Settings",
      description: "Photo visibility, profile details, and search pause",
      icon: "shield-checkmark-outline",
      onPress: () => router.push("/settings/privacy"),
    },
    {
      label: "Notification Settings",
      description: "Requests, match alerts, and delivery channels",
      icon: "notifications-outline",
      onPress: () => router.push("/settings/notifications"),
    },
    {
      label: "Blocked Users",
      description: "View and unblock members you have blocked",
      icon: "ban-outline",
      onPress: () => router.push("/settings/blocked-users"),
    },
  ];

  const supportItems: SettingsRowItem[] = [
    {
      label: "Help & Support",
      icon: "call-outline",
      onPress: () => router.push("/profile/help-support"),
    },
    {
      label: "Privacy Policy",
      icon: "lock-closed-outline",
      onPress: () => router.push("/profile/privacy-policy"),
    },
    {
      label: "Terms of Service",
      icon: "document-text-outline",
      onPress: () => router.push("/profile/terms"),
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SettingsSection title="Account & Safety" items={accountItems} />
        <SettingsSection title="Support & Legal" items={supportItems} />

        <Pressable
          onPress={handleLogout}
          accessibilityRole="button"
          accessibilityLabel="Logout"
          style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
        >
          <Text style={styles.logoutBtnText}>Logout</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    gap: 8,
  },
  backBtn: {
    width: 30,
    height: 30,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 18,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textSecondary,
    paddingHorizontal: 2,
  },
  menuCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  menuDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  rowDesc: {
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.textSecondary,
  },
  logoutBtn: {
    height: 48,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primary,
  },
  rowPressed: {
    backgroundColor: COLORS.illustrationBg,
  },
  pressed: {
    opacity: 0.85,
  },
});