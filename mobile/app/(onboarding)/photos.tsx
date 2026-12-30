import { useRef, useState } from "react";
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
import { useProfile } from "../../src/context/ProfileContext";
import { getProtectedMediaSource, mobileRequest } from "../../src/services/api";
import { profileService } from "../../src/services/profile.service";
import { uploadService } from "../../src/services/upload.service";
import { useAuthStore } from "../../src/store/authStore";
import {
  getProfileCopy,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type AllowedMime = "image/jpeg" | "image/png" | "image/webp";
type BackendKycType = "PAN" | "Aadhaar" | "Passport" | "Driving License";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

// Session caches keyed by "<memberId>:<localUri>" to prevent duplicate uploads on retry/revisit
const uploadedPhotoCache = new Map<string, string>();
const uploadedKycCache = new Map<string, string>();

type DisplaySlot =
  | { kind: "local"; uri: string }
  | { kind: "server"; mediaId: string }
  | { kind: "empty" };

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

function mapIdTypeToBackend(idType: string): BackendKycType {
  const normalized = idType.trim();
  if (normalized === "Aadhaar Card" || normalized === "Aadhaar") {
    return "Aadhaar";
  }
  if (normalized === "Passport") {
    return "Passport";
  }
  if (normalized === "Driving Licence" || normalized === "Driving License") {
    return "Driving License";
  }
  return "PAN";
}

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

function extensionForMime(mime: AllowedMime): string {
  return mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
}

export default function PhotosVerificationScreen() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const { profile, media, refreshProfile } = useProfile();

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
  const setVerificationStatus = useOnboardingStore(
    (state) => state.setVerificationStatus,
  );

  const mimeByUriRef = useRef(new Map<string, AllowedMime>());
  const fileNameByUriRef = useRef(new Map<string, string>());

  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [idError, setIdError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const busy = uploading || removing;
  const copy = getProfileCopy(managedBy, relation);
  const activeIdLabel = idType || "PAN Card";

  const serverPhotos = media.filter((m) => m.kind === "photo");
  const serverKyc = media.filter((m) => m.kind === "kyc_pan");
  const serverPhotoIdSet = new Set(serverPhotos.map((m) => String(m.id)));
  const serverKycIdSet = new Set(serverKyc.map((m) => String(m.id)));

  const mappedServerIds = new Set<string>();
  if (user?.id) {
    const prefix = `${user.id}:`;
    for (const [cacheKey, mediaId] of uploadedPhotoCache.entries()) {
      if (cacheKey.startsWith(prefix) && serverPhotoIdSet.has(mediaId)) {
        mappedServerIds.add(mediaId);
      }
    }
  }

  const unmappedServerPhotos = serverPhotos.filter(
    (m) => !mappedServerIds.has(String(m.id)),
  );

  let serverCursor = 0;
  const displaySlots: DisplaySlot[] = photos.map((localUri) => {
    if (localUri) return { kind: "local", uri: localUri };
    const serverItem = unmappedServerPhotos[serverCursor];
    if (serverItem) {
      serverCursor += 1;
      return { kind: "server", mediaId: String(serverItem.id) };
    }
    return { kind: "empty" };
  });

  const serverVerificationStatus =
    typeof profile?.verification_status === "string"
      ? profile.verification_status
      : null;

  const pickImage = async (
    onPicked: (asset: ImagePicker.ImagePickerAsset) => void,
  ) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission needed",
        "Please allow photo library access to upload images.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > MAX_UPLOAD_BYTES) {
        Alert.alert(
          "File too large",
          "Please select an image smaller than 5 MB.",
        );
        return;
      }
      onPicked(asset);
    }
  };

  const handlePickPhoto = (index: number) => {
    if (busy) return;
    void pickImage((asset) => {
      const mime = resolveMimeType(asset);
      mimeByUriRef.current.set(asset.uri, mime);
      fileNameByUriRef.current.set(
        asset.uri,
        asset.fileName ?? `photo-${Date.now()}.${extensionForMime(mime)}`,
      );
      setUploadError(null);
      setPhotoAt(index, asset.uri);
    });
  };

  const handleRemovePhoto = async (index: number, slot: DisplaySlot) => {
    if (busy) return;
    setUploadError(null);

    if (slot.kind === "local") {
      const cacheKey = user?.id ? `${user.id}:${slot.uri}` : null;
      const uploadedId = cacheKey
        ? uploadedPhotoCache.get(cacheKey)
        : undefined;

      if (uploadedId && serverPhotoIdSet.has(uploadedId)) {
        setRemoving(true);
        try {
          await mobileRequest(`/media/${encodeURIComponent(uploadedId)}`, {
            method: "DELETE",
          });
          if (cacheKey) uploadedPhotoCache.delete(cacheKey);
          await refreshProfile().catch(() => {});
        } catch (err) {
          Alert.alert(
            "Could not remove photo",
            err instanceof Error ? err.message : "Please try again.",
          );
          setRemoving(false);
          return;
        }
        setRemoving(false);
      } else if (cacheKey) {
        uploadedPhotoCache.delete(cacheKey);
      }

      mimeByUriRef.current.delete(slot.uri);
      fileNameByUriRef.current.delete(slot.uri);
      setPhotoAt(index, null);
      return;
    }

    if (slot.kind === "server") {
      setRemoving(true);
      try {
        await mobileRequest(`/media/${encodeURIComponent(slot.mediaId)}`, {
          method: "DELETE",
        });
        await refreshProfile().catch(() => {});
      } catch (err) {
        Alert.alert(
          "Could not remove photo",
          err instanceof Error ? err.message : "Please try again.",
        );
      } finally {
        setRemoving(false);
      }
    }
  };

  const handlePickIdDocument = () => {
    if (busy) return;
    void pickImage((asset) => {
      const mime = resolveMimeType(asset);
      const sizeMb = asset.fileSize
        ? `${(asset.fileSize / (1024 * 1024)).toFixed(1)} MB`
        : "Ready";
      const fileName =
        asset.fileName ??
        `${activeIdLabel.toLowerCase().replace(/\s+/g, "-")}.${extensionForMime(mime)}`;

      mimeByUriRef.current.set(asset.uri, mime);
      fileNameByUriRef.current.set(asset.uri, fileName);
      setUploadError(null);
      setIdDocument({
        uri: asset.uri,
        name: fileName,
        sizeLabel: `${sizeMb} • Selected`,
      });
    });
  };

  const handleFinish = async () => {
    if (busy) return;

    const formatErr = validateOptionalIdNumber(idType, idNumber);
    if (formatErr) {
      setIdError(formatErr);
      return;
    }

    if (!user?.id) {
      setUploadError("Session expired. Please log in again.");
      return;
    }

    setIdError(null);
    setUploadError(null);
    setUploading(true);

    try {
      let currentServerPhotoCount = serverPhotos.length;
      let didUploadAny = false;

      // 1. Upload any new profile photos (backend enforces max 3)
      for (const localUri of photos) {
        if (!localUri) continue;
        const cacheKey = `${user.id}:${localUri}`;
        const existingId = uploadedPhotoCache.get(cacheKey);
        if (existingId && serverPhotoIdSet.has(existingId)) continue;

        if (currentServerPhotoCount >= 3) {
          throw new Error(
            "Maximum 3 profile photos allowed. Remove an existing photo first.",
          );
        }

        const res = await uploadService.uploadImage({
          uri: localUri,
          memberId: user.id,
          kind: "photo",
          mimeType: mimeByUriRef.current.get(localUri) ?? "image/jpeg",
          fileName: fileNameByUriRef.current.get(localUri),
        });

        uploadedPhotoCache.set(cacheKey, res.id);
        serverPhotoIdSet.add(res.id);
        currentServerPhotoCount += 1;
        didUploadAny = true;
      }

      // 2. Upload ID document first, then submit KYC verification
      if (idDocument) {
        const kycKey = `${user.id}:${idDocument.uri}`;
        const existingKycId = uploadedKycCache.get(kycKey);
        const alreadyUploaded = Boolean(
          existingKycId && serverKycIdSet.has(existingKycId),
        );

        if (!alreadyUploaded) {
          const uploadedKyc = await uploadService.uploadImage({
            uri: idDocument.uri,
            memberId: user.id,
            kind: "kyc_pan",
            mimeType: mimeByUriRef.current.get(idDocument.uri) ?? "image/jpeg",
            fileName:
              fileNameByUriRef.current.get(idDocument.uri) ?? idDocument.name,
          });

          uploadedKycCache.set(kycKey, uploadedKyc.id);
          serverKycIdSet.add(uploadedKyc.id);

          await profileService.submitKyc(mapIdTypeToBackend(activeIdLabel));
          setVerificationStatus("pending");
          didUploadAny = true;
        }
      }

      if (didUploadAny) {
        await refreshProfile().catch(() => {});
      }

      router.replace("/(onboarding)/complete");
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Upload failed. Please check your connection and try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSkip = () => {
    if (busy) return;
    setIdError(null);
    setUploadError(null);
    router.replace("/(onboarding)/complete");
  };

  const statusBanner = uploading
    ? "Uploading..."
    : removing
      ? "Removing photo..."
      : uploadError;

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
          {displaySlots.map((slot, index) => {
            const isMain = index === 0;
            const isEmpty = slot.kind === "empty";

            return (
              <Pressable
                key={index}
                onPress={
                  slot.kind === "server"
                    ? undefined
                    : () => handlePickPhoto(index)
                }
                style={[
                  styles.photoSlot,
                  isMain && isEmpty && styles.mainPhotoSlot,
                ]}
              >
                {slot.kind === "local" ? (
                  <>
                    <Image
                      source={{ uri: slot.uri }}
                      style={styles.photoImage}
                    />
                    <Pressable
                      onPress={() => {
                        void handleRemovePhoto(index, slot);
                      }}
                      hitSlop={8}
                      style={styles.removePhotoBtn}
                    >
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    </Pressable>
                  </>
                ) : slot.kind === "server" ? (
                  <>
                    <Image
                      source={getProtectedMediaSource(slot.mediaId, token)}
                      style={styles.photoImage}
                    />
                    <Pressable
                      onPress={() => {
                        void handleRemovePhoto(index, slot);
                      }}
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

        {!idDocument &&
        (serverVerificationStatus === "Pending" ||
          serverVerificationStatus === "Verified") ? (
          <View style={styles.existingStatusBox}>
            <Ionicons
              name={
                serverVerificationStatus === "Verified"
                  ? "checkmark-circle-outline"
                  : "time-outline"
              }
              size={18}
              color={COLORS.accent}
            />
            <Text style={styles.existingStatusText}>
              {serverVerificationStatus === "Verified"
                ? "Your ID is verified."
                : "Your ID document is submitted and pending review."}
            </Text>
          </View>
        ) : null}

        <DropdownPicker
          label="ID Type"
          placeholder="Select ID"
          value={idType}
          options={ID_TYPE_OPTIONS}
          onSelect={(val) => {
            setIdType(val);
            setIdError(null);
            setUploadError(null);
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
                : text.toUpperCase(),
            );
            setIdError(null);
          }}
        />

        <View style={styles.uploadBox}>
          <Text style={styles.uploadTitle}>Choose a {activeIdLabel}</Text>
          <Text style={styles.uploadSubtitle}>
            JPEG, PNG and WebP formats up to 5MB
          </Text>
          <Pressable
            onPress={handlePickIdDocument}
            disabled={busy}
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
            <Pressable
              onPress={() => {
                if (busy) return;
                setIdDocument(null);
                setUploadError(null);
              }}
              hitSlop={8}
            >
              <Ionicons
                name="trash-outline"
                size={20}
                color={COLORS.textPrimary}
              />
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      {statusBanner ? (
        <View style={styles.summaryBar}>
          <Text
            style={[
              styles.summaryText,
              (uploading || removing) && styles.savingText,
            ]}
          >
            {statusBanner}
          </Text>
        </View>
      ) : null}

      <StepFooter
        onPrimaryPress={() => {
          void handleFinish();
        }}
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
  existingStatusBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.noticeBg,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  existingStatusText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textPrimary,
    fontWeight: "500",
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
  summaryBar: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
    backgroundColor: COLORS.noticeBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.noticeBorder,
  },
  summaryText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
    textAlign: "center",
  },
  savingText: {
    color: COLORS.textPrimary,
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
