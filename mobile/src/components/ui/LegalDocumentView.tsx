import { type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";
import { useAuthStore } from "../../store/authStore";

export type LegalBlock =
  | { type: "subheading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "labeled"; label: string; text: string }
  | { type: "bullets"; items: string[] };

export interface LegalSection {
  title: string;
  blocks: LegalBlock[];
}

interface LegalDocumentViewProps {
  title: string;
  meta?: string;
  sections: LegalSection[];
  footer?: ReactNode;
}

export function LegalDocumentView({
  title,
  meta,
  sections,
  footer,
}: LegalDocumentViewProps) {
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(
        useAuthStore.getState().token
          ? "/(tabs)/profile"
          : "/(auth)/select-profile"
      );
    }
  };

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
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {meta ? <Text style={styles.metaText}>{meta}</Text> : null}

        {sections.map((section) => (
          <View key={section.title} style={styles.card}>
            <Text style={styles.sectionTitle}>{section.title}</Text>

            {section.blocks.map((block, index) => {
              if (block.type === "subheading") {
                return (
                  <Text key={index} style={styles.subheading}>
                    {block.text}
                  </Text>
                );
              }

              if (block.type === "labeled") {
                return (
                  <Text key={index} style={styles.bodyText}>
                    <Text style={styles.boldLead}>{block.label} </Text>
                    {block.text}
                  </Text>
                );
              }

              if (block.type === "bullets") {
                return (
                  <View key={index} style={styles.bulletList}>
                    {block.items.map((item, itemIdx) => (
                      <View key={itemIdx} style={styles.bulletRow}>
                        <Text style={styles.bulletDot}>•</Text>
                        <Text style={styles.bulletText}>{item}</Text>
                      </View>
                    ))}
                  </View>
                );
              }

              return (
                <Text key={index} style={styles.bodyText}>
                  {block.text}
                </Text>
              );
            })}
          </View>
        ))}
      </ScrollView>

      {footer}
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
    paddingBottom: SPACING.sm,
    gap: 8,
  },
  backBtn: {
    width: 30,
    height: 30,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  metaText: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  subheading: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  bodyText: {
    fontSize: 12.5,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  boldLead: {
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  bulletList: {
    gap: 6,
    paddingLeft: 4,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  bulletDot: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  bulletText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.8,
  },
});