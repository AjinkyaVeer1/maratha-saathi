import { useState } from "react";
import {
  ActivityIndicator,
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
import { router } from "expo-router";
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
import { FormInput } from "../../src/components/ui/Input";
import { ID_TYPE_OPTIONS } from "../../src/constants/options";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { profileService } from "../../src/services/profile.service";
import { uploadService } from "../../src/services/upload.service";
import { useAuthStore } from "../../src/store/authStore";
import {
  type UploadedFile,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

type AllowedMime = "image/jpeg" | "image/png" | "image/webp";
type BackendKycType = "PAN" | "Aadhaar" | "Passport" | "Driving License";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function mapIdTypeToBackend(idType: string): BackendKycType {
  const normalized = idType.trim();
  if (normalized === "Aadhaar Card" || normalized === "Aadhaar") {
    return "Aadhaar";
  }
  if (normalized === "Passport") return "Passport";
  if (normalized === "Driving Licence" || normalized === "Driving License") {
    return "Driving License";
  }
  return "PAN";
}

function validateIdNumber(idType: string, raw: string): string | null {
  const value = raw.trim().toUpperCase();
  if (!value) return `Please enter your ${idType || "PAN Card"} number.`;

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
  if (activeType === "Driving License" && value.length < 8) {
  return "Enter a valid Driving License number.";
}
  return null;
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

function extForMime(mime: AllowedMime): string {
  return mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
}

export default function IdVerificationScreen() {
  const user = useAuthStore((state) => state.user);
  const { profile, refreshProfile } = useProfile();

  const idType = useOnboardingStore((state) => state.idType);
  const idNumber = useOnboardingStore((state) => state.idNumber);
  const idDocument = useOnboardingStore((state) => state.idDocument);

  const setIdType = useOnboardingStore((state) => state.setIdType);
  const setIdNumber = useOnboardingStore((state) => state.setIdNumber);
  const setIdDocument = useOnboardingStore((state) => state.setIdDocument);
  const setVerificationStatus = useOnboardingStore(
    (state) => state.setVerificationStatus
  );

  const [draftType, setDraftType] = useState(idType || "PAN Card");
  const [draftNumber, setDraftNumber] = useState(idNumber);
  const [draftDoc, setDraftDoc] = useState<UploadedFile | null>(idDocument);
  const [draftMime, setDraftMime] = useState<AllowedMime>("image/jpeg");
  const [uploadedForUri, setUploadedForUri] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeLabel = draftType || "PAN Card";
  const serverStatus =
    typeof profile?.verification_status === "string"
      ? profile.verification_status
      : (user?.verificationStatus ?? "Not Submitted");
  const rejectReason =
    typeof profile?.kyc_reject_reason === "string" &&
    profile.kyc_reject_reason.trim()
      ? profile.kyc_reject_reason.trim()
      : null;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  };

  const handlePickDocument = async () => {
    if (submitting) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permission needed",
        "Please allow photo library access to upload your ID."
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
      Alert.alert("File too large", "Please select an image smaller than 5 MB.");
      return;
    }

    const mime = resolveMimeType(asset);
    const sizeMb = asset.fileSize
      ? `${(asset.fileSize / (1024 * 1024)).toFixed(1)} MB`
      : "Ready";

    setErrorMsg(null);
    setDraftMime(mime);
    setUploadedForUri(null);
    setDraftDoc({
      uri: asset.uri,
      name:
        asset.fileName ??
        `${activeLabel.toLowerCase().replace(/\s+/g, "-")}.${extForMime(mime)}`,
      sizeLabel: `${sizeMb} • Selected`,
    });
  };

  const handleSave = async () => {
    if (submitting) return;

    const numErr = validateIdNumber(activeLabel, draftNumber);
    if (numErr) {
      setErrorMsg(numErr);
      return;
    }
    if (!draftDoc) {
      setErrorMsg(`Please upload your ${activeLabel}.`);
      return;
    }
    if (!user?.id) {
      setErrorMsg("Session expired. Please log in again.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // Upload ID image first (avoid duplicate upload on retry if submitKyc fails)
      if (uploadedForUri !== draftDoc.uri) {
        await uploadService.uploadImage({
          uri: draftDoc.uri,
          memberId: user.id,
          kind: "kyc_pan",
          mimeType: draftMime,
          fileName: draftDoc.name,
        });
        setUploadedForUri(draftDoc.uri);
      }

      await profileService.submitKyc(mapIdTypeToBackend(activeLabel));

      setIdType(draftType);
      setIdNumber(draftNumber.trim().toUpperCase());
      setIdDocument(draftDoc);
      setVerificationStatus("pending");
      await refreshProfile().catch(() => {});
      router.replace("/profile/id-submitted");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not submit ID verification. Please try again."
      );
    } finally {
      setSubmitting(false);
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
        <Text style={styles.title}>ID Verification</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.subtitle}>
          Select ID. Your ID is never shown publicly.
        </Text>

        {serverStatus === "Verified" || serverStatus === "Pending" || rejectReason ? (
          <View style={styles.statusBanner}>
            <Ionicons
              name={
                serverStatus === "Verified"
                  ? "checkmark-circle-outline"
                  : rejectReason
                    ? "alert-circle-outline"
                    : "time-outline"
              }
              size={18}
              color={COLORS.accent}
            />
            <Text style={styles.statusBannerText}>
              {serverStatus === "Verified"
                ? "Your ID is verified."
                : serverStatus === "Pending"
                  ? "Your ID document is submitted and pending manual review."
                  : `Previous submission needed re-upload: ${rejectReason}`}
            </Text>
          </View>
        ) : null}

        <DropdownPicker
          placeholder="Select ID"
          value={draftType}
          options={ID_TYPE_OPTIONS}
          onSelect={(val) => {
            setDraftType(val);
            setErrorMsg(null);
          }}
        />

        <FormInput
          placeholder={`Enter ${activeLabel} Number`}
          autoCapitalize="characters"
          keyboardType={
            activeLabel === "Aadhaar Card" ? "number-pad" : "default"
          }
          value={draftNumber}
          onChangeText={(text) => {
            setDraftNumber(
              activeLabel === "Aadhaar Card"
                ? text.replace(/\D/g, "").slice(0, 12)
                : text.toUpperCase()
            );
            setErrorMsg(null);
          }}
        />

        <View style={styles.uploadBox}>
          <Text style={styles.uploadTitle}>Choose a {activeLabel}</Text>
          <Text style={styles.uploadSubtitle}>
            JPEG, PNG and WebP formats up to 5MB
          </Text>
          <Pressable
            onPress={() => {
              void handlePickDocument();
            }}
            disabled={submitting}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.uploadBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.uploadBtnText}>Upload {activeLabel}</Text>
          </Pressable>
        </View>

        {draftDoc ? (
          <View style={styles.fileCard}>
            <Ionicons
              name="document-text-outline"
              size={22}
              color={COLORS.textPrimary}
            />
            <View style={styles.fileMeta}>
              <Text numberOfLines={1} style={styles.fileName}>
                {draftDoc.name}
              </Text>
              <Text style={styles.fileSize}>{draftDoc.sizeLabel}</Text>
            </View>
            <Pressable onPress={() => setPreviewUri(draftDoc.uri)} hitSlop={8}>
              <Ionicons
                name="eye-outline"
                size={20}
                color={COLORS.textPrimary}
              />
            </Pressable>
            <Pressable
              onPress={() => {
                if (submitting) return;
                setDraftDoc(null);
                setUploadedForUri(null);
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

      {errorMsg ? (
        <View style={styles.errorBar}>
          <Text style={styles.errorText} accessibilityRole="alert">
            {errorMsg}
          </Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <Pressable
          onPress={() => {
            void handleSave();
          }}
          disabled={submitting}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.saveBtn,
            submitting && styles.saveBtnDisabled,
            !submitting && pressed && styles.pressed,
          ]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.saveBtnText}>Save</Text>
          )}
        </Pressable>
      </View>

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
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.noticeBg,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  statusBannerText: {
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
    opacity: 0.85,
  },
});