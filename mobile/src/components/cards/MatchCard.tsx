import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Path } from "react-native-svg";
import { COLORS, RADIUS } from "../../constants/theme";
import { getProtectedMediaSource } from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import type { MatchProfile } from "../../store/matchStore";

interface MatchCardProps {
  profile: MatchProfile;
  isSaved: boolean;
  isPaidMember: boolean;
  onToggleSave: (profileId: string) => void;
  onUpgradePress: () => void;
  onCardPress?: (profile: MatchProfile) => void;
}

function PortraitPlaceholder({ locked }: { locked: boolean }) {
  return (
    <View
      style={[
        styles.placeholderCanvas,
        locked ? styles.placeholderLocked : styles.placeholderWarm,
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 320 360">
        <Circle
          cx={160}
          cy={125}
          r={56}
          fill={locked ? "rgba(255,255,255,0.08)" : "rgba(90,15,31,0.14)"}
        />
        <Path
          d="M52 350 C52 250, 268 250, 268 350 Z"
          fill={locked ? "rgba(255,255,255,0.06)" : "rgba(90,15,31,0.12)"}
        />
      </Svg>
    </View>
  );
}

export function MatchCard({
  profile,
  isSaved,
  isPaidMember,
  onToggleSave,
  onUpgradePress,
  onCardPress,
}: MatchCardProps) {
  const token = useAuthStore((s) => s.token);
  const [failedPhotoKey, setFailedPhotoKey] = useState<string | null>(null);

  const showLockOverlay = profile.photoLocked && !isPaidMember;
  const mediaId = profile.primaryPhotoId ?? profile.photoIds?.[0] ?? null;
  const photoKey = mediaId ?? profile.photoUrl ?? "";
  const imageSource = mediaId
    ? getProtectedMediaSource(mediaId, token)
    : profile.photoUrl
      ? { uri: profile.photoUrl }
      : null;
  const showImage = Boolean(imageSource && failedPhotoKey !== photoKey);

  const captionParts = [
    `Managed by ${profile.managedByLabel}${profile.profileCode ? `, ${profile.profileCode}` : ""}`,
    profile.postedDate || null,
  ].filter(Boolean);

  const professionParts = [
    profile.profession || null,
    profile.workCity || null,
    profile.earning ? `Earns ~ ${profile.earning}` : null,
  ].filter(Boolean);

  return (
    <Pressable
      onPress={() => onCardPress?.(profile)}
      accessibilityRole="button"
      accessibilityLabel={`${profile.name}${profile.age ? `, ${profile.age}` : ""}`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      {/* Background photo or styled placeholder */}
      {showImage && imageSource ? (
        <Image
          source={imageSource}
          style={styles.photo}
          resizeMode="cover"
          blurRadius={showLockOverlay ? 18 : 0}
          onError={() => setFailedPhotoKey(photoKey)}
        />
      ) : (
        <PortraitPlaceholder locked={showLockOverlay} />
      )}

      {/* Subtle multi-band dark scrim for metadata readability */}
      <View pointerEvents="none" style={styles.scrimContainer}>
        <View style={styles.scrimLight} />
        <View style={styles.scrimMid} />
        <View style={styles.scrimDark} />
      </View>

      {/* Locked overlay for paid-only photos */}
      {showLockOverlay ? (
        <View style={styles.lockOverlay}>
          <Text style={styles.lockTitle}>
            Photo visible to paid members only
          </Text>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onUpgradePress();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.upgradeBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.upgradeBtnText}>Upgrade to view</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Top badges row */}
      <View style={styles.topRow}>
        <View style={styles.topLeftGroup}>
          {profile.verified ? (
            <View style={styles.verifiedCircle}>
              <Ionicons name="checkmark" size={13} color="#FFFFFF" />
            </View>
          ) : null}
          {profile.subCaste ? (
            <View style={styles.castePill}>
              <Text numberOfLines={1} style={styles.castePillText}>
                {profile.subCaste}
              </Text>
            </View>
          ) : null}
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onToggleSave(profile.id);
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? "Remove bookmark" : "Save profile"}
          style={({ pressed }) => [
            styles.bookmarkBtn,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={isSaved ? "bookmark" : "bookmark-outline"}
            size={16}
            color={isSaved ? COLORS.accent : COLORS.textPrimary}
          />
        </Pressable>
      </View>

      {/* Bottom profile metadata */}
      <View style={styles.infoOverlay}>
        <Text numberOfLines={1} style={styles.metaCaption}>
          {captionParts.join(" • ")}
        </Text>

        <Text numberOfLines={1} style={styles.nameText}>
          {profile.name}
          {profile.age > 0 ? `, ${profile.age}` : ""}
        </Text>

        <View style={styles.statsRow}>
          {profile.heightLabel ? (
            <View style={styles.statItem}>
              <Ionicons name="resize-outline" size={12} color="#F2EAE7" />
              <Text style={styles.statText}>{profile.heightLabel}</Text>
            </View>
          ) : null}

          {profile.city ? (
            <View style={styles.statItem}>
              <Ionicons name="location-outline" size={12} color="#F2EAE7" />
              <Text numberOfLines={1} style={styles.statText}>
                {profile.city}
              </Text>
            </View>
          ) : null}

          {profile.education ? (
            <View style={[styles.statItem, styles.statItemFlex]}>
              <Ionicons name="school-outline" size={12} color="#F2EAE7" />
              <Text numberOfLines={1} style={styles.statText}>
                {profile.education}
              </Text>
            </View>
          ) : null}
        </View>

        {professionParts.length > 0 ? (
          <Text numberOfLines={1} style={styles.professionText}>
            {professionParts.join(" • ")}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    height: 360,
    borderRadius: RADIUS.lg,
    overflow: "hidden",
    backgroundColor: "#261B1A",
    position: "relative",
  },
  cardPressed: {
    opacity: 0.96,
  },
  photo: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  placeholderCanvas: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  placeholderWarm: {
    backgroundColor: "#D8C1B4",
  },
  placeholderLocked: {
    backgroundColor: "#1B1413",
  },
  scrimContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 155,
  },
  scrimLight: {
    flex: 1,
    backgroundColor: "rgba(20, 14, 13, 0.16)",
  },
  scrimMid: {
    flex: 1,
    backgroundColor: "rgba(20, 14, 13, 0.45)",
  },
  scrimDark: {
    flex: 1.5,
    backgroundColor: "rgba(20, 14, 13, 0.80)",
  },
  lockOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 48,
    left: 0,
    backgroundColor: "rgba(15, 10, 10, 0.62)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  lockTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
    textAlign: "center",
  },
  upgradeBtn: {
    backgroundColor: COLORS.gold,
    paddingHorizontal: 26,
    paddingVertical: 11,
    borderRadius: RADIUS.sm,
  },
  upgradeBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#22180C",
  },
  topRow: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  verifiedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  castePill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  castePillText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  bookmarkBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  infoOverlay: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 14,
    gap: 4,
  },
  metaCaption: {
    fontSize: 10,
    color: "rgba(255, 255, 255, 0.80)",
  },
  nameText: {
    fontSize: 19,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
  },
  statItemFlex: {
    flexShrink: 1,
  },
  statText: {
    fontSize: 11,
    color: "#F5ECE8",
  },
  professionText: {
    fontSize: 11,
    color: "rgba(255, 255, 255, 0.88)",
    marginTop: 2,
  },
  pressed: {
    opacity: 0.78,
  },
});