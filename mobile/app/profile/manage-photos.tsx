import { useState } from "react";
import {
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
import { router } from "expo-router";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import {
  type PhotoVisibility,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

const VISIBILITY_OPTIONS: Array<{ value: PhotoVisibility; label: string }> = [
  { value: "all", label: "Visible to all members" },
  { value: "premium", label: "Visible to premium members" },
];

export default function ManagePhotosScreen() {
  const photos = useOnboardingStore((state) => state.photos);
  const photoVisibility = useOnboardingStore((state) => state.photoVisibility);
  const setPhotos = useOnboardingStore((state) => state.setPhotos);
  const setPhotoVisibility = useOnboardingStore(
    (state) => state.setPhotoVisibility
  );

  const [draftPhotos, setDraftPhotos] = useState<(string | null)[]>([
    ...photos,
  ]);
  const [draftVisibility, setDraftVisibility] =
    useState<PhotoVisibility>(photoVisibility);

  const handlePickPhoto = async (index: number) => {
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

    if (!result.canceled && result.assets[0]) {
      setDraftPhotos((prev) => {
        const next = [...prev];
        next[index] = result.assets[0].uri;
        return next;
      });
    }
  };

  const handleRemovePhoto = (index: number) => {
    setDraftPhotos((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const handleSave = () => {
    // TODO: upload changed photos + PATCH /api/profile/photo-visibility
    setPhotos(draftPhotos);
    setPhotoVisibility(draftVisibility);
    router.back();
  };

  const mainPhoto = draftPhotos[0] ?? null;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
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
          onPress={() => handlePickPhoto(0)}
          accessibilityRole="button"
          accessibilityLabel={mainPhoto ? "Change main photo" : "Add main photo"}
          style={[styles.mainSlot, !mainPhoto && styles.mainSlotEmpty]}
        >
          {mainPhoto ? (
            <>
              <Image
                source={{ uri: mainPhoto }}
                style={styles.photoFill}
                resizeMode="cover"
              />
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
            const uri = draftPhotos[slotIndex] ?? null;
            return (
              <Pressable
                key={slotIndex}
                onPress={() => handlePickPhoto(slotIndex)}
                accessibilityRole="button"
                accessibilityLabel={
                  uri ? `Change photo ${slotIndex + 1}` : `Add photo ${slotIndex + 1}`
                }
                style={styles.secondarySlot}
              >
                {uri ? (
                  <>
                    <Image
                      source={{ uri }}
                      style={styles.photoFill}
                      resizeMode="cover"
                    />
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
                onPress={() => setDraftVisibility(option.value)}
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

      <View style={styles.footer}>
        <Pressable
          onPress={handleSave}
          accessibilityRole="button"
          style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}
        >
          <Text style={styles.saveBtnText}>Save</Text>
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
  saveBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});