import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { MatchCard } from "../../src/components/cards/MatchCard";
import { COLORS, SPACING } from "../../src/constants/theme";
import { useMatchStore } from "../../src/store/matchStore";

export default function SavedScreen() {
  const profiles = useMatchStore((state) => state.profiles);
  const savedIds = useMatchStore((state) => state.savedIds);
  const isPaidMember = useMatchStore((state) => state.isPaidMember);
  const toggleSaved = useMatchStore((state) => state.toggleSaved);

  const savedProfiles = useMemo(
    () => profiles.filter((p) => savedIds.includes(p.id)),
    [profiles, savedIds]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved</Text>
      </View>

      {savedProfiles.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons
            name="bookmark-outline"
            size={36}
            color={COLORS.placeholder}
          />
          <Text style={styles.emptyTitle}>No saved profiles yet</Text>
          <Text style={styles.emptySub}>
            Tap the bookmark icon on Discover cards to save them here.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {savedProfiles.map((profile) => (
            <MatchCard
              key={profile.id}
              profile={profile}
              isSaved
              isPaidMember={isPaidMember}
              onToggleSave={toggleSaved}
              onUpgradePress={() => router.push("/plans")}
              onCardPress={(item) =>
                router.push({
                  pathname: "/view-profile",
                  params: { profileId: item.id },
                })
              }
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
    gap: 14,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: COLORS.textPrimary },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: "center" },
});