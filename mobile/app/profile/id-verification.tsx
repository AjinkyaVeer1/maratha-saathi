import { useState } from "react";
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
import { router } from "expo-router";
import { DropdownPicker } from "../../src/components/forms/DropdownPicker";
import { FormInput } from "../../src/components/ui/Input";
import { ID_TYPE_OPTIONS } from "../../src/constants/options";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import {
  type UploadedFile,
  useOnboardingStore,
} from "../../src/store/onboardingStore";

export default function IdVerificationScreen() {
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
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const activeLabel = draftType || "PAN Card";

  const handlePickDocument = async () => {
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

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const sizeMb = asset.fileSize
        ? `${(asset.fileSize / (1024 * 1024)).toFixed(1)} MB`
        : "Ready";
      setDraftDoc({
        uri: asset.uri,
        name:
          asset.fileName ??
          `${activeLabel.toLowerCase().replace(/\s+/g, "-")}.jpg`,
        sizeLabel: `${sizeMb} • Uploaded`,
      });
    }
  };

  const handleSave = () => {
    if (!draftNumber.trim()) {
      Alert.alert("Missing ID Number", `Please enter your ${activeLabel} number.`);
      return;
    }
    if (!draftDoc) {
      Alert.alert("Upload Required", `Please upload your ${activeLabel}.`);
      return;
    }

    // TODO: upload ID document and trigger manual review in backend
    setIdType(draftType);
    setIdNumber(draftNumber.trim());
    setIdDocument(draftDoc);
    setVerificationStatus("pending");
    router.replace("/profile/id-submitted");
  };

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

        <DropdownPicker
          placeholder="Select ID"
          value={draftType}
          options={ID_TYPE_OPTIONS}
          onSelect={setDraftType}
        />

        <FormInput
          placeholder={`Enter ${activeLabel} Number`}
          autoCapitalize="characters"
          value={draftNumber}
          onChangeText={setDraftNumber}
        />

        <View style={styles.uploadBox}>
          <Text style={styles.uploadTitle}>Choose a {activeLabel}</Text>
          <Text style={styles.uploadSubtitle}>
            JPEG, PNG and PDF formats up to 5MB
          </Text>
          <Pressable
            onPress={handlePickDocument}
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
            <Pressable onPress={() => setDraftDoc(null)} hitSlop={8}>
              <Ionicons
                name="trash-outline"
                size={20}
                color={COLORS.textPrimary}
              />
            </Pressable>
          </View>
        ) : null}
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