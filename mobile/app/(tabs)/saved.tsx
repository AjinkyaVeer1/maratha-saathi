import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { MatchCard } from "../../src/components/cards/MatchCard";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useAuthStore } from "../../src/store/authStore";
import { useMatchStore } from "../../src/store/matchStore";

export default function SavedScreen() {
  const authUser = useAuthStore((state) => state.user);
  const savedProfiles = useMatchStore((state) => state.savedProfiles);
  const isPaidMember = useMatchStore((state) => state.isPaidMember);
  const loadingSaved = useMatchStore((state) => state.loadingSaved);
  const error = useMatchStore((state) => state.error);
  const fetchSaved = useMatchStore((state) => state.fetchSaved);
  const toggleSaved = useMatchStore((state) => state.toggleSaved);

  const [refreshing, setRefreshing] = useState(false);

  const effectiveIsPaid = authUser
    ? authUser.plan === "Silver" || authUser.plan === "Gold"
    : isPaidMember;

  useFocusEffect(
    useCallback(() => {
      void fetchSaved();
    }, [fetchSaved])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchSaved();
    } finally {
      setRefreshing(false);
    }
  }, [fetchSaved]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved</Text>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => {
              void handleRefresh();
            }}
            hitSlop={8}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {loadingSaved && savedProfiles.length === 0 ? (
        <View style={styles.empty}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : savedProfiles.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.emptyScroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void handleRefresh();
              }}
              tintColor={COLORS.accent}
            />
          }
        >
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
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                void handleRefresh();
              }}
              tintColor={COLORS.accent}
            />
          }
        >
          {savedProfiles.map((profile) => (
            <MatchCard
              key={profile.id}
              profile={profile}
              isSaved
              isPaidMember={effectiveIsPaid}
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
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.noticeBg,
    borderWidth: 1,
    borderColor: COLORS.noticeBorder,
    borderRadius: RADIUS.sm,
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.error,
  },
  retryText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.accent,
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
    gap: 14,
  },
  emptyScroll: {
    flexGrow: 1,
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