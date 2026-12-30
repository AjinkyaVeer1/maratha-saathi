import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  SelectDropdownModal,
  SelectTrigger,
} from "../../src/components/SelectDropdownModal";
import {
  CITY_OTHER_OPTION,
  DEFAULT_COUNTRY_CONFIG,
  getCitiesForState,
  getCountryConfig,
  getCountryNames,
  getStatesForCountry,
} from "../../src/constants/locations";
import { COLORS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { useOnboardingStore } from "../../src/store/onboardingStore";

type ActivePicker = "country" | "state" | "city" | null;

type AddressFieldErrorKey =
  | "country"
  | "state"
  | "city"
  | "customCity"
  | "landmark"
  | "houseNo"
  | "postalCode";

type AddressErrors = Partial<Record<AddressFieldErrorKey, string>>;

function isCustomSavedCity(
  country: string,
  state: string,
  city: string
): boolean {
  if (!country || !state || !city) return false;
  const list = getCitiesForState(country, state);
  return !list.includes(city) || city === CITY_OTHER_OPTION;
}

export default function ProfileAddressScreen() {
  const { address, updateAddress } = useProfile();
  const saving = useOnboardingStore((state) => state.saving);
  const syncToBackend = useOnboardingStore((state) => state.syncToBackend);

  const [country, setCountry] = useState(address.country);
  const [stateName, setStateName] = useState(address.state);
  const [city, setCity] = useState(() => {
    if (!address.city) return "";
    return isCustomSavedCity(address.country, address.state, address.city)
      ? CITY_OTHER_OPTION
      : address.city;
  });
  const [customCity, setCustomCity] = useState(() => {
    if (!address.city || address.city === CITY_OTHER_OPTION) return "";
    return isCustomSavedCity(address.country, address.state, address.city)
      ? address.city
      : "";
  });
  const [landmark, setLandmark] = useState(address.landmark);
  const [houseNo, setHouseNo] = useState(address.houseNo);
  const [postalCode, setPostalCode] = useState(address.postalCode);

  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  const countryOptions = useMemo(() => getCountryNames(), []);
  const selectedConfig = useMemo(
    () => getCountryConfig(country) ?? DEFAULT_COUNTRY_CONFIG,
    [country]
  );
  const stateOptions = useMemo(
    () => (country ? getStatesForCountry(country) : []),
    [country]
  );
  const cityOptions = useMemo(
    () => (country && stateName ? getCitiesForState(country, stateName) : []),
    [country, stateName]
  );

  const clearErrors = (...keys: AddressFieldErrorKey[]) => {
    if (saveError) setSaveError(null);
    setErrors((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const key of keys) {
        if (next[key]) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  };

  const handleSelectCountry = (nextCountry: string) => {
    if (nextCountry === country) return;
    setCountry(nextCountry);
    setStateName("");
    setCity("");
    setCustomCity("");
    setPostalCode("");
    clearErrors("country", "state", "city", "customCity", "postalCode");
  };

  const handleSelectState = (nextState: string) => {
    if (nextState === stateName) return;
    setStateName(nextState);
    setCity("");
    setCustomCity("");
    clearErrors("state", "city", "customCity");
  };

  const handleSelectCity = (nextCity: string) => {
    setCity(nextCity);
    if (nextCity !== CITY_OTHER_OPTION) {
      setCustomCity("");
    }
    clearErrors("city", "customCity");
  };

  const handleOpenStatePicker = () => {
    if (!country) {
      setErrors((prev) => ({
        ...prev,
        state: "Please select a country first.",
      }));
      return;
    }
    setActivePicker("state");
  };

  const handleOpenCityPicker = () => {
    if (!country) {
      setErrors((prev) => ({
        ...prev,
        city: "Please select a country first.",
      }));
      return;
    }
    if (!stateName) {
      setErrors((prev) => ({
        ...prev,
        city: `Please select a ${selectedConfig.stateLabel.toLowerCase()} first.`,
      }));
      return;
    }
    setActivePicker("city");
  };

  const handlePostalChange = (rawText: string) => {
    let next = rawText;
    if (selectedConfig.postalNumericOnly) {
      next = next.replace(/\D/g, "");
    } else if (selectedConfig.postalAutoUppercase) {
      next = next.toUpperCase();
    }
    setPostalCode(next.slice(0, selectedConfig.postalMaxLength));
    clearErrors("postalCode");
  };

  const validate = (): boolean => {
    const nextErrors: AddressErrors = {};

    if (!country) {
      nextErrors.country = "Please select a country.";
    }
    if (!stateName) {
      nextErrors.state = `Please select a ${selectedConfig.stateLabel.toLowerCase()}.`;
    }
    if (!city) {
      nextErrors.city = `Please select a ${selectedConfig.cityLabel.toLowerCase()}.`;
    } else if (city === CITY_OTHER_OPTION && !customCity.trim()) {
      nextErrors.customCity = "Please enter your city, town, or village.";
    }
    if (!landmark.trim()) {
      nextErrors.landmark = "Please enter a landmark.";
    }
    if (!houseNo.trim()) {
      nextErrors.houseNo = `Please enter ${selectedConfig.houseLabel.toLowerCase()}.`;
    }

    const trimmedPostal = postalCode.trim();
    if (selectedConfig.postalRequired && !trimmedPostal) {
      nextErrors.postalCode = `Please enter ${selectedConfig.postalLabel}.`;
    } else if (
      trimmedPostal &&
      !selectedConfig.postalPattern.test(trimmedPostal)
    ) {
      nextErrors.postalCode = selectedConfig.postalError;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/profile/edit");
    }
  };

  const handleSave = async () => {
    if (saving || !validate()) return;

    updateAddress({
      country,
      state: stateName,
      city: city === CITY_OTHER_OPTION ? customCity.trim() : city,
      landmark: landmark.trim(),
      houseNo: houseNo.trim(),
      postalCode: postalCode.trim(),
    });

    setSaveError(null);
    try {
      await syncToBackend();
      handleBack();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save address."
      );
    }
  };

  const pickerTitle =
    activePicker === "country"
      ? "Select Country"
      : activePicker === "state"
        ? selectedConfig.statePlaceholder
        : selectedConfig.cityPlaceholder;

  const pickerOptions =
    activePicker === "country"
      ? countryOptions
      : activePicker === "state"
        ? stateOptions
        : cityOptions;

  const pickerSelected =
    activePicker === "country"
      ? country
      : activePicker === "state"
        ? stateName
        : city;

  const handlePickerSelect = (value: string) => {
    if (activePicker === "country") {
      handleSelectCountry(value);
    } else if (activePicker === "state") {
      handleSelectState(value);
    } else if (activePicker === "city") {
      handleSelectCity(value);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={handleBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Ionicons
              name="chevron-back"
              size={22}
              color={COLORS.textPrimary}
            />
          </Pressable>
          <Text style={styles.headerTitle}>Address</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.form}>
            <SelectTrigger
              label="Country"
              value={country}
              placeholder="Select Country"
              error={errors.country}
              onPress={() => setActivePicker("country")}
            />

            <SelectTrigger
              label={selectedConfig.stateLabel}
              value={stateName}
              placeholder={selectedConfig.statePlaceholder}
              error={errors.state}
              dimmed={!country}
              onPress={handleOpenStatePicker}
            />

            <SelectTrigger
              label={selectedConfig.cityLabel}
              value={city}
              placeholder={selectedConfig.cityPlaceholder}
              error={errors.city}
              dimmed={!country || !stateName}
              onPress={handleOpenCityPicker}
            />

            {city === CITY_OTHER_OPTION ? (
              <View style={styles.fieldWrap}>
                <Text style={styles.label}>
                  City / Town / Village
                  <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  value={customCity}
                  onChangeText={(text) => {
                    setCustomCity(text);
                    clearErrors("customCity");
                  }}
                  placeholder="Enter City / Town / Village"
                  placeholderTextColor="#7E7670"
                  style={[
                    styles.input,
                    errors.customCity ? styles.inputError : null,
                  ]}
                />
                {errors.customCity ? (
                  <Text style={styles.errorText}>{errors.customCity}</Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.fieldWrap}>
              <Text style={styles.label}>
                Landmark<Text style={styles.asterisk}>*</Text>
              </Text>
              <TextInput
                value={landmark}
                onChangeText={(text) => {
                  setLandmark(text);
                  clearErrors("landmark");
                }}
                placeholder="Enter Landmark"
                placeholderTextColor="#7E7670"
                style={[
                  styles.input,
                  errors.landmark ? styles.inputError : null,
                ]}
              />
              {errors.landmark ? (
                <Text style={styles.errorText}>{errors.landmark}</Text>
              ) : null}
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.label}>
                {selectedConfig.houseLabel}
                <Text style={styles.asterisk}>*</Text>
              </Text>
              <TextInput
                value={houseNo}
                onChangeText={(text) => {
                  setHouseNo(text);
                  clearErrors("houseNo");
                }}
                placeholder={selectedConfig.housePlaceholder}
                placeholderTextColor="#7E7670"
                style={[styles.input, errors.houseNo ? styles.inputError : null]}
              />
              {errors.houseNo ? (
                <Text style={styles.errorText}>{errors.houseNo}</Text>
              ) : null}
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.label}>
                {selectedConfig.postalLabel}
                {selectedConfig.postalRequired ? (
                  <Text style={styles.asterisk}>*</Text>
                ) : null}
              </Text>
              <TextInput
                key={selectedConfig.code}
                value={postalCode}
                onChangeText={handlePostalChange}
                placeholder={selectedConfig.postalPlaceholder}
                placeholderTextColor="#7E7670"
                keyboardType={selectedConfig.postalKeyboard}
                maxLength={selectedConfig.postalMaxLength}
                autoCapitalize={
                  selectedConfig.postalAutoUppercase ? "characters" : "none"
                }
                autoCorrect={false}
                style={[
                  styles.input,
                  errors.postalCode ? styles.inputError : null,
                ]}
              />
              {errors.postalCode ? (
                <Text style={styles.errorText}>{errors.postalCode}</Text>
              ) : null}
            </View>
          </View>
        </ScrollView>

        {saveError ? (
          <View style={styles.errorBar}>
            <Text style={styles.errorBarText} accessibilityRole="alert">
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
            accessibilityLabel="Save Changes"
            style={({ pressed }) => [
              styles.saveBtn,
              saving && styles.saveBtnDisabled,
              !saving && pressed && styles.pressed,
            ]}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.saveBtnText}>Save Changes</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <SelectDropdownModal
        visible={activePicker !== null}
        title={pickerTitle}
        options={pickerOptions}
        selectedValue={pickerSelected}
        onSelect={handlePickerSelect}
        onClose={() => setActivePicker(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  headerSpacer: {
    width: 34,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  form: {
    gap: 16,
  },
  fieldWrap: {
    gap: 6,
  },
  label: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#3A322D",
  },
  asterisk: {
    color: "#E03B24",
    fontWeight: "700",
  },
  input: {
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  inputError: {
    borderColor: "#E03B24",
  },
  errorText: {
    fontSize: 11.5,
    color: "#C44106",
  },
  errorBar: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    backgroundColor: COLORS.noticeBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.noticeBorder,
  },
  errorBarText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.error,
    textAlign: "center",
  },
  footer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingTop: 14,
    paddingBottom: 14,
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
    fontSize: 14.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});