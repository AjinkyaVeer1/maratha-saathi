import { useState } from "react";
import { router } from "expo-router";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
import {
  StepFooter,
  StepHeader,
} from "../../src/components/forms/StepProgress";
import { FormInput } from "../../src/components/ui/Input";
import { ID_TYPE_OPTIONS } from "../../src/constants/options";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import {
  getProfileCopy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

function validateOptionalIdNumber(idType: string, raw: string): string | null {
  const value = raw.trim().toUpperCase();
  if (!value) return null;

  const activeType = idType || "PAN Card";
  if (activeType === "PAN Card" && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value)) {
    return "Enter a valid PAN number (e.g. ABCDE1234F).";
  }
  if (
    activeType === "Aadhaar Card" &&
    !/^\d{12}$/.test(value.replace(/\s/g, ""))
  ) {
    return "Enter a valid 12-digit Aadhaar number.";
  }
  if (activeType === "Passport" && !/^[A-Z][0-9]{7}$/.test(value)) {
    return "Enter a valid Passport number (e.g. A1234567).";
  }
  if (activeType === "Driving Licence" && value.length < 8) {
    return "Enter a valid Driving Licence number.";
  }
  return null;
}

export default function PhotosVerificationScreen() {
  const managedBy = useOnboardingStore((state) => state.managedBy);
  const relation = useOnboardingStore((state) => state.relation);
  const photos = useOnboardingStore((state) => state.photos);
  const idType = useOnboardingStore((state) => state.idType);
  const idNumber = useOnboardingStore((state) => state.idNumber);
  const idDocument = useOnboardingStore((state) => state.idDocument);

  const setPhotoAt = useOnboardingStore((state) => state.setPhotoAt);
  const setIdType = useOnboardingStore((state) => state.setIdType);
  const setIdNumber = useOnboardingStore((state) => state.setIdNumber);
  const setIdDocument = useOnboardingStore((state) => state.setIdDocument);

  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [idError, setIdError] = useState<string | null>(null);

  const copy = getProfileCopy(managedBy, relation);
  const activeIdLabel = idType || "PAN Card";

  const pickImage = async (
    onPicked: (asset: ImagePicker.ImagePickerAsset) => void
  ) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission needed",
        "Please allow photo library access to upload images."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      onPicked(result.assets[0]);
    }
  };

  const handlePickPhoto = (index: number) => {
    pickImage((asset) => {
      setPhotoAt(index, asset.uri);
    });
  };

  const handlePickIdDocument = () => {
    pickImage((asset) => {
      const sizeMb = asset.fileSize
        ? `${(asset.fileSize / (1024 * 1024)).toFixed(1)} MB`
        : "Ready";
      setIdDocument({
        uri: asset.uri,
        name:
          asset.fileName ??
          `${activeIdLabel.toLowerCase().replace(/\s+/g, "-")}.jpg`,
        sizeLabel: `${sizeMb} • Uploaded`,
      });
    });
  };

  const handleFinish = () => {
    const formatErr = validateOptionalIdNumber(idType, idNumber);
    if (formatErr) {
      setIdError(formatErr);
      return;
    }
    // TODO: upload photos + ID document, save profile via API, then route to /(tabs)/home
    router.replace("/(onboarding)/complete");
  };

  const handleSkip = () => {
    setIdError(null);
    router.replace("/(onboarding)/complete");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <StepHeader step={6} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>{copy.photosTitle}</Text>
        <Text style={styles.subtitle}>
          Profiles with photos get 5x more responses.
        </Text>

        <Text style={styles.fieldLabel}>Profile Photos</Text>
        <View style={styles.photoGrid}>
          {photos.map((uri, index) => {
            const isMain = index === 0;
            return (
              <Pressable
                key={index}
                onPress={() => handlePickPhoto(index)}
                style={[
                  styles.photoSlot,
                  isMain && !uri && styles.mainPhotoSlot,
                ]}
              >
                {uri ? (
                  <>
                    <Image source={{ uri }} style={styles.photoImage} />
                    <Pressable
                      onPress={() => setPhotoAt(index, null)}
                      hitSlop={8}
                      style={styles.removePhotoBtn}
                    >
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    </Pressable>
                  </>
                ) : (
                  <View style={styles.slotContent}>
                    <Ionicons
                      name="add"
                      size={22}
                      color={isMain ? COLORS.accent : COLORS.placeholder}
                    />
                    {isMain ? (
                      <Text style={styles.mainPhotoText}>Main Photo</Text>
                    ) : null}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionHeading}>{copy.idVerificationTitle}</Text>
        <Text style={styles.subtitle}>
          Select ID. Your ID is never shown publicly.
        </Text>

        <DropdownPicker
          label="ID Type"
          placeholder="Select ID"
          value={idType}
          options={ID_TYPE_OPTIONS}
          onSelect={(val) => {
            setIdType(val);
            setIdError(null);
          }}
        />

        <FormInput
          placeholder={`Enter ${activeIdLabel} Number`}
          autoCapitalize="characters"
          keyboardType={
            activeIdLabel === "Aadhaar Card" ? "number-pad" : "default"
          }
          value={idNumber}
          error={idError ?? undefined}
          onChangeText={(text) => {
            setIdNumber(
              activeIdLabel === "Aadhaar Card"
                ? text.replace(/\D/g, "").slice(0, 12)
                : text.toUpperCase()
            );
            setIdError(null);
          }}
        />

        <View style={styles.uploadBox}>
          <Text style={styles.uploadTitle}>Choose a {activeIdLabel}</Text>
          <Text style={styles.uploadSubtitle}>
            JPEG, PNG and PDF formats up to 5MB
          </Text>
          <Pressable
            onPress={handlePickIdDocument}
            style={({ pressed }) => [
              styles.uploadBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.uploadBtnText}>Upload {activeIdLabel}</Text>
          </Pressable>
        </View>

        {idDocument ? (
          <View style={styles.fileCard}>
            <Ionicons
              name="document-text-outline"
              size={22}
              color={COLORS.textPrimary}
            />
            <View style={styles.fileMeta}>
              <Text numberOfLines={1} style={styles.fileName}>
                {idDocument.name}
              </Text>
              <Text style={styles.fileSize}>{idDocument.sizeLabel}</Text>
            </View>
            <Pressable
              onPress={() => setPreviewUri(idDocument.uri)}
              hitSlop={8}
            >
              <Ionicons
                name="eye-outline"
                size={20}
                color={COLORS.textPrimary}
              />
            </Pressable>
            <Pressable onPress={() => setIdDocument(null)} hitSlop={8}>
              <Ionicons
                name="trash-outline"
                size={20}
                color={COLORS.textPrimary}
              />
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      <StepFooter
        onPrimaryPress={handleFinish}
        secondaryLabel="I will fill this later"
        secondaryVariant="button"
        onSecondaryPress={handleSkip}
      />

      <Modal
        visible={previewUri !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <Pressable
          style={styles.previewBackdrop}
          onPress={() => setPreviewUri(null)}
        >
          {previewUri ? (
            <Image
              source={{ uri: previewUri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          ) : null}
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  title: {
    fontSize: 26,
    lineHeight: 33,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  sectionHeading: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textPrimary,
  },
  photoGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 4,
  },
  photoSlot: {
    flex: 1,
    aspectRatio: 0.92,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  mainPhotoSlot: {
    backgroundColor: COLORS.illustrationBg,
    borderColor: "#F2A572",
  },
  slotContent: {
    alignItems: "center",
    gap: 4,
  },
  mainPhotoText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.accent,
  },
  photoImage: {
    width: "100%",
    height: "100%",
  },
  removePhotoBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(31, 22, 23, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  uploadBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.md,
    alignItems: "center",
    gap: 6,
  },
  uploadTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  uploadSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  uploadBtn: {
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  uploadBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.accent,
  },
  fileCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },
  fileMeta: {
    flex: 1,
  },
  fileName: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  fileSize: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.lg,
  },
  previewImage: {
    width: "100%",
    height: "75%",
  },
  pressed: {
    opacity: 0.8,
  },
});