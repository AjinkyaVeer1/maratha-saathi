import { useMemo, useState } from "react";
import {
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
import Svg, { Circle, Path } from "react-native-svg";
import { MatchCard } from "../../src/components/cards/MatchCard";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { useAiMatchStore } from "../../src/store/aiMatchStore";
import { useMatchStore } from "../../src/store/matchStore";
import { useOnboardingStore } from "../../src/store/onboardingStore";
import {
  type AiMatchResult,
  computeAiMatches,
} from "../../src/utils/aiMatcher";

function SparkleAccent({ size = 15 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.5C12.5 8 15 10.5 20.5 11C15 11.5 12.5 14 12 19.5C11.5 14 9 11.5 3.5 11C9 10.5 11.5 8 12 2.5Z"
        fill={COLORS.accent}
      />
    </Svg>
  );
}

function ScoreRing({ score }: { score: number }) {
  const size = 46;
  const stroke = 4;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);
  const ringColor = score >= 85 ? COLORS.verifiedText : "#C88A1E";

  return (
    <View style={styles.ringWrap}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#ECE5E0"
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={ringColor}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={[styles.ringText, { color: ringColor }]}>{score}%</Text>
    </View>
  );
}

interface AiMatchResultItemProps {
  item: AiMatchResult;
  isSaved: boolean;
  isPaidMember: boolean;
  requestState: "none" | "sent" | "accepted";
  onToggleSave: (profileId: string) => void;
  onUpgradePress: () => void;
  onViewProfile: () => void;
  onSendRequest: () => void;
}

function AiMatchResultItem({
  item,
  isSaved,
  isPaidMember,
  requestState,
  onToggleSave,
  onUpgradePress,
  onViewProfile,
  onSendRequest,
}: AiMatchResultItemProps) {
  const { profile, score, tags, explanation } = item;

  return (
    <View style={styles.resultGroup}>
      <MatchCard
        profile={profile}
        isSaved={isSaved}
        isPaidMember={isPaidMember}
        onToggleSave={onToggleSave}
        onUpgradePress={onUpgradePress}
        onCardPress={() => onViewProfile()}
      />

      <View style={styles.aiStrip}>
        <View style={styles.aiStripTop}>
          <ScoreRing score={score} />

          <View style={styles.tagsWrap}>
            {tags.map((tag, idx) => (
              <View
                key={`${profile.id}-${idx}`}
                style={[
                  styles.tagPill,
                  tag.tone === "gold" && styles.tagGold,
                  tag.tone === "green" && styles.tagGreen,
                  tag.tone === "neutral" && styles.tagNeutral,
                ]}
              >
                <Text
                  style={[
                    styles.tagText,
                    tag.tone === "gold" && styles.tagTextGold,
                    tag.tone === "green" && styles.tagTextGreen,
                    tag.tone === "neutral" && styles.tagTextNeutral,
                  ]}
                >
                  {tag.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.reasonBox}>
          <View style={styles.reasonIcon}>
            <SparkleAccent size={14} />
          </View>
          <Text style={styles.reasonText}>{explanation}</Text>
        </View>

        <View style={styles.cardActions}>
          <Pressable
            onPress={onViewProfile}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.outlineBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.outlineBtnText}>View profile</Text>
          </Pressable>

          <Pressable
            onPress={onSendRequest}
            disabled={requestState !== "none"}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.solidBtn,
              requestState !== "none" && styles.sentBtn,
              pressed && requestState === "none" && styles.pressed,
            ]}
          >
            {requestState !== "none" ? (
              <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            ) : null}
            <Text style={styles.solidBtnText}>
              {requestState === "accepted"
                ? "Connected"
                : requestState === "sent"
                  ? "Request sent"
                  : "Send request"}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function AiMatchResultsScreen() {
  const [showAll, setShowAll] = useState(false);

  const onboardingGender = useOnboardingStore(
    (state) => state.basicInfo.gender
  );
  const { gender: profileGender } = useProfile();
  const effectiveGender = onboardingGender || profileGender || "";

  const profiles = useMatchStore((state) => state.profiles);
  const savedIds = useMatchStore((state) => state.savedIds);
  const requests = useMatchStore((state) => state.requests);
  const isPaidMember = useMatchStore((state) => state.isPaidMember);
  const toggleSaved = useMatchStore((state) => state.toggleSaved);
  const sendConnectRequest = useMatchStore((state) => state.sendConnectRequest);

  const storedResults = useAiMatchStore((state) => state.results);
  const preferences = useAiMatchStore((state) => state.preferences);

  const results = useMemo(() => {
    if (storedResults.length > 0) return storedResults;
    return computeAiMatches(profiles, preferences, effectiveGender);
  }, [storedResults, profiles, preferences, effectiveGender]);

  const visibleResults = showAll ? results : results.slice(0, 3);

  const getRequestState = (
    profileId: string
  ): "none" | "sent" | "accepted" => {
    if (
      requests.some(
        (r) => r.profileId === profileId && r.status === "accepted"
      )
    ) {
      return "accepted";
    }
    if (
      requests.some((r) => r.profileId === profileId && r.status === "sent")
    ) {
      return "sent";
    }
    return "none";
  };

  const handleBack = () => {
    router.replace("/(tabs)/home");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Back to home"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
        </Pressable>

        <View style={styles.headerTextWrap}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Your AI matches</Text>
            <SparkleAccent size={16} />
          </View>
          <Text style={styles.subtitle}>
            {results.length}{" "}
            {results.length === 1 ? "profile fits" : "profiles fit"} your
            answers
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.estimateNote}>
          Guna Milan scores are estimated until Kundali details are connected.
        </Text>

        <View style={styles.cardsList}>
          {visibleResults.map((item) => (
            <AiMatchResultItem
              key={item.profile.id}
              item={item}
              isSaved={savedIds.includes(item.profile.id)}
              isPaidMember={isPaidMember}
              requestState={getRequestState(item.profile.id)}
              onToggleSave={toggleSaved}
              onUpgradePress={() => router.push("/plans")}
              onViewProfile={() =>
                router.push({
                  pathname: "/view-profile",
                  params: { profileId: item.profile.id, from: "ai-match" },
                })
              }
              onSendRequest={() => {
                sendConnectRequest(
                  item.profile.id,
                  effectiveGender.trim() ? effectiveGender : undefined
                );
              }}
            />
          ))}
        </View>

        {results.length > 3 ? (
          <View style={styles.footerToggleRow}>
            <Text style={styles.footerCountText}>
              Showing {visibleResults.length} of {results.length} matches.{" "}
            </Text>
            <Pressable
              onPress={() => setShowAll((prev) => !prev)}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.footerToggleLink}>
                {showAll ? "Show top 3" : "See all matches"}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const serifFont = Platform.select({ ios: "Georgia", android: "serif" });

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
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: serifFont,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  estimateNote: {
    fontSize: 11,
    color: COLORS.textSecondary,
    paddingHorizontal: 2,
  },
  cardsList: {
    gap: 20,
  },
  resultGroup: {
    gap: 8,
  },
  aiStrip: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
  },
  aiStripTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  ringWrap: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  ringText: {
    position: "absolute",
    fontSize: 11,
    fontWeight: "700",
  },
  tagsWrap: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tagPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  tagGold: {
    backgroundColor: COLORS.goldBg,
  },
  tagGreen: {
    backgroundColor: COLORS.verifiedBg,
  },
  tagNeutral: {
    backgroundColor: "#F2ECE7",
  },
  tagText: {
    fontSize: 11,
    fontWeight: "700",
  },
  tagTextGold: {
    color: "#8B5E12",
  },
  tagTextGreen: {
    color: COLORS.verifiedText,
  },
  tagTextNeutral: {
    color: "#4F4540",
  },
  reasonBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: COLORS.illustrationBg,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  reasonIcon: {
    marginTop: 2,
  },
  reasonText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17.5,
    color: "#4A3A30",
  },
  cardActions: {
    flexDirection: "row",
    gap: 10,
  },
  outlineBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: "#8C827D",
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  solidBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  sentBtn: {
    backgroundColor: COLORS.danger,
  },
  solidBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  footerToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    flexWrap: "wrap",
  },
  footerCountText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  footerToggleLink: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#C44E0E",
  },
  pressed: {
    opacity: 0.85,
  },
});