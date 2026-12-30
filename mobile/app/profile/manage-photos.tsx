import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import {
  getProtectedMediaSource,
  mobileRequest,
} from "../../src/services/api";
import { profileService } from "../../src/services/profile.service";
import { uploadService } from "../../src/services/upload.service";
import { useAuthStore } from "../../src/store/authStore";
import {
  type PhotoVisibility,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type AllowedMime = "image/jpeg" | "image/png" | "image/webp";

type PhotoSlot =
  | { kind: "empty" }
  | { kind: "server"; mediaId: string }
  | { kind: "local"; uri: string; mimeType: AllowedMime; fileName: string };

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const VISIBILITY_OPTIONS: Array<{ value: PhotoVisibility; label: string }> = [
  { value: "all", label: "Visible to all members" },
  { value: "premium", label: "Visible to premium members" },
];

function resolveMimeType(asset: ImagePicker.ImagePickerAsset): AllowedMime {
  const raw = (asset.mimeType ?? "").toLowerCase();
  if (raw === "image/png") return "image/png";
  if (raw === "image/webp") return "image/webp";
  if (raw === "image/jpeg" || raw === "image/jpg") return "image/jpeg";

  const name = (asset.fileName ?? asset.uri ?? "").toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function extForMime(mime: AllowedMime): string {
  return mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
}

function buildSlotsFromMedia(media: Array<Record<string, unknown>>): PhotoSlot[] {
  const serverPhotos = media.filter((m) => m.kind === "photo").slice(0, 3);
  const out: PhotoSlot[] = [
    { kind: "empty" },
    { kind: "empty" },
    { kind: "empty" },
  ];
  serverPhotos.forEach((item, idx) => {
    if (item.id) {
      out[idx] = { kind: "server", mediaId: String(item.id) };
    }
  });
  return out;
}

export default function ManagePhotosScreen() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const { profile, media, refreshProfile } = useProfile();

  const photoVisibility = useOnboardingStore((state) => state.photoVisibility);
  const setPhotos = useOnboardingStore((state) => state.setPhotos);
  const setPhotoVisibility = useOnboardingStore(
    (state) => state.setPhotoVisibility
  );

  const [slots, setSlots] = useState<PhotoSlot[]>(() =>
    buildSlotsFromMedia(media)
  );
  const [removedServerIds, setRemovedServerIds] = useState<string[]>([]);
  const [draftVisibility, setDraftVisibility] =
    useState<PhotoVisibility>(photoVisibility);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!dirty && !saving) {
        void refreshProfile();
      }
    }, [dirty, saving, refreshProfile])
  );

  useEffect(() => {
    if (!dirty && !saving) {
      setSlots(buildSlotsFromMedia(media));
      setDraftVisibility(photoVisibility);
    }
  }, [media, photoVisibility, dirty, saving]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  };

  const handlePickPhoto = async (index: number) => {
    if (saving) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission needed",
        "Please allow photo library access to upload photos."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_UPLOAD_BYTES) {
      Alert.alert(
        "File too large",
        "Please choose an image smaller than 5 MB."
      );
      return;
    }

    const mimeType = resolveMimeType(asset);
    const fileName =
      asset.fileName ?? `photo-${Date.now()}.${extForMime(mimeType)}`;

    setSaveError(null);
    setDirty(true);

    const existingSlot = slots[index];
    if (existingSlot.kind === "server") {
      setRemovedServerIds((prev) =>
        prev.includes(existingSlot.mediaId)
          ? prev
          : [...prev, existingSlot.mediaId]
      );
    }

    setSlots((prev) => {
      const next = [...prev];
      next[index] = { kind: "local", uri: asset.uri, mimeType, fileName };
      return next;
    });
  };

  const handleRemovePhoto = (index: number) => {
    if (saving) return;
    const existingSlot = slots[index];
    if (existingSlot.kind === "empty") return;

    setSaveError(null);
    setDirty(true);

    if (existingSlot.kind === "server") {
      setRemovedServerIds((prev) =>
        prev.includes(existingSlot.mediaId)
          ? prev
          : [...prev, existingSlot.mediaId]
      );
    }

    setSlots((prev) => {
      const next = [...prev];
      next[index] = { kind: "empty" };
      return next;
    });
  };

  const handleSave = async () => {
    if (saving) return;
    if (!user?.id) {
      setSaveError("Session expired. Please log in again.");
      return;
    }

    setSaving(true);
    setSaveError(null);

    let pendingRemovals = [...removedServerIds];
    let currentSlots = [...slots];

    try {
      // 1. Delete removed/replaced server photos first so we never hit the 3-photo limit
      for (const mediaId of removedServerIds) {
        await mobileRequest(`/media/${encodeURIComponent(mediaId)}`, {
          method: "DELETE",
        });
        pendingRemovals = pendingRemovals.filter((id) => id !== mediaId);
        setRemovedServerIds(pendingRemovals);
      }

      // 2. Upload newly picked local images
      for (let i = 0; i < currentSlots.length; i += 1) {
        const slot = currentSlots[i];
        if (slot.kind !== "local") continue;

        const uploaded = await uploadService.uploadImage({
          uri: slot.uri,
          memberId: user.id,
          kind: "photo",
          mimeType: slot.mimeType,
          fileName: slot.fileName,
        });

        currentSlots = currentSlots.map((item, idx) =>
          idx === i ? { kind: "server", mediaId: uploaded.id } : item
        );
        setSlots(currentSlots);
      }

      // 3. Merge photoVisibility into existing privacy_prefs_json so other settings stay intact
      const existingPrivacy =
        profile?.privacyPrefs && typeof profile.privacyPrefs === "object"
          ? (profile.privacyPrefs as Record<string, unknown>)
          : {};

      await profileService.updatePrivacy({
        ...existingPrivacy,
        photoVisibility: draftVisibility,
      });

      setPhotoVisibility(draftVisibility);
      setPhotos([null, null, null]);
      setDirty(false);
      await refreshProfile().catch(() => {});
      handleBack();
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Could not save photos. Please try again."
      );
      await refreshProfile().catch(() => {});
    } finally {
      setSaving(false);
    }
  };

  const renderSlotImage = (slot: PhotoSlot) => {
    if (slot.kind === "local") {
      return (
        <Image
          source={{ uri: slot.uri }}
          style={styles.photoFill}
          resizeMode="cover"
        />
      );
    }
    if (slot.kind === "server") {
      return (
        <Image
          source={getProtectedMediaSource(slot.mediaId, token)}
          style={styles.photoFill}
          resizeMode="cover"
        />
      );
    }
    return null;
  };

  const mainSlot = slots[0];
  const hasMain = mainSlot.kind !== "empty";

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
        <Text style={styles.title}>Manage Photo</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Photo Slot */}
        <Pressable
          onPress={() => {
            void handlePickPhoto(0);
          }}
          accessibilityRole="button"
          accessibilityLabel={hasMain ? "Change main photo" : "Add main photo"}
          style={[styles.mainSlot, !hasMain && styles.mainSlotEmpty]}
        >
          {hasMain ? (
            <>
              {renderSlotImage(mainSlot)}
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  handleRemovePhoto(0);
                }}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.removePill,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.removePillText}>Remove</Text>
              </Pressable>
            </>
          ) : (
            <View style={styles.slotCenter}>
              <Ionicons name="add" size={26} color={COLORS.accent} />
              <Text style={styles.mainSlotLabel}>Main Photo</Text>
            </View>
          )}
        </Pressable>

        {/* Secondary Photo Slots */}
        <View style={styles.secondaryRow}>
          {[1, 2].map((slotIndex) => {
            const slot = slots[slotIndex];
            const filled = slot.kind !== "empty";
            return (
              <Pressable
                key={slotIndex}
                onPress={() => {
                  void handlePickPhoto(slotIndex);
                }}
                accessibilityRole="button"
                accessibilityLabel={
                  filled
                    ? `Change photo ${slotIndex + 1}`
                    : `Add photo ${slotIndex + 1}`
                }
                style={styles.secondarySlot}
              >
                {filled ? (
                  <>
                    {renderSlotImage(slot)}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        handleRemovePhoto(slotIndex);
                      }}
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.removePill,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.removePillText}>Remove</Text>
                    </Pressable>
                  </>
                ) : (
                  <Ionicons name="add" size={24} color={COLORS.placeholder} />
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Choose Photo Display */}
        <Text style={styles.sectionTitle}>Choose Photo Display</Text>

        <View
          style={styles.radioGroup}
          accessibilityRole="radiogroup"
          accessibilityLabel="Choose Photo Display"
        >
          {VISIBILITY_OPTIONS.map((option) => {
            const selected = draftVisibility === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  setDirty(true);
                  setDraftVisibility(option.value);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [
                  styles.radioCard,
                  selected ? styles.radioCardSelected : styles.radioCardDefault,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.radioOuter,
                    selected
                      ? styles.radioOuterSelected
                      : styles.radioOuterDefault,
                  ]}
                >
                  {selected ? <View style={styles.radioInner} /> : null}
                </View>
                <Text style={styles.radioLabel}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {saveError ? (
        <View style={styles.errorBar}>
          <Text style={styles.errorText} accessibilityRole="alert">
            {saveError}
          </Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <Pressable
          onPress={() => {
            void handleSave();
          }}
          disabled={saving}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.saveBtn,
            saving && styles.saveBtnDisabled,
            !saving && pressed && styles.pressed,
          ]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.saveBtnText}>Save</Text>
          )}
        </Pressable>
      </View>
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
    gap: 14,
  },
  mainSlot: {
    width: "100%",
    height: 250,
    borderRadius: RADIUS.md,
    overflow: "hidden",
    backgroundColor: COLORS.illustrationBg,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  mainSlotEmpty: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#F2A572",
  },
  slotCenter: {
    alignItems: "center",
    gap: 4,
  },
  mainSlotLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
  },
  secondaryRow: {
    flexDirection: "row",
    gap: 12,
  },
  secondarySlot: {
    flex: 1,
    aspectRatio: 0.92,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  photoFill: {
    width: "100%",
    height: "100%",
  },
  removePill: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
  },
  removePillText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  radioGroup: {
    gap: 10,
  },
  radioCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  radioCardDefault: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  radioCardSelected: {
    backgroundColor: COLORS.noticeBg,
    borderColor: COLORS.noticeBorder,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterDefault: {
    borderColor: COLORS.dotActive,
  },
  radioOuterSelected: {
    borderColor: COLORS.accent,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.accent,
  },
  radioLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  errorBar: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    backgroundColor: COLORS.noticeBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.noticeBorder,
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingTop: 12,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  saveBtn: {
    height: 50,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});