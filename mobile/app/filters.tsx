import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { DropdownPicker } from "../src/components/forms/DropdownPicker";
import { RangeSlider } from "../src/components/ui/RangeSlider";
import {
  CITY_OPTIONS,
  COUNTRY_OPTIONS,
  EDUCATION_OPTIONS,
  FILTER_DIET_OPTIONS,
  FILTER_EARNING_OPTIONS,
  FILTER_MARITAL_OPTIONS,
  MANGLIK_OPTIONS,
  STATE_OPTIONS,
  SUB_CASTE_OPTIONS,
} from "../src/constants/options";
import { COLORS, RADIUS, SPACING } from "../src/constants/theme";
import {
  type AppliedFilters,
  DEFAULT_AGE_RANGE,
  DEFAULT_HEIGHT_RANGE,
  formatHeightDots,
  useMatchStore,
} from "../src/store/matchStore";

interface ChipGroupProps {
  label: string;
  options: readonly string[];
  value: string;
  onSelect: (next: string) => void;
}

function ChipGroup({ label, options, value, onSelect }: ChipGroupProps) {
  return (
    <View style={styles.chipSection}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chipsWrap}>
        {options.map((opt) => {
          const active = value === opt;
          return (
            <Pressable
              key={opt}
              onPress={() => onSelect(active ? "" : opt)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {opt}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function FiltersScreen() {
  const appliedFilters = useMatchStore((state) => state.appliedFilters);
  const setAppliedFilters = useMatchStore((state) => state.setAppliedFilters);
  const fetchProfiles = useMatchStore((state) => state.fetchProfiles);

  const [scrollEnabled, setScrollEnabled] = useState(true);

  const [ageRange, setAgeRange] = useState<[number, number]>(
    appliedFilters?.ageRange ?? DEFAULT_AGE_RANGE
  );
  const [heightRange, setHeightRange] = useState<[number, number]>(
    appliedFilters?.heightRange ?? DEFAULT_HEIGHT_RANGE
  );
  const [diet, setDiet] = useState(appliedFilters?.diet ?? "Vegetarian");
  const [maritalStatus, setMaritalStatus] = useState(
    appliedFilters?.maritalStatus ?? "Unmarried"
  );
  const [subCaste, setSubCaste] = useState(appliedFilters?.subCaste ?? "");
  const [manglik, setManglik] = useState(appliedFilters?.manglik ?? "No");
  const [country, setCountry] = useState(appliedFilters?.country ?? "");
  const [state, setState] = useState(appliedFilters?.state ?? "");
  const [city, setCity] = useState(appliedFilters?.city ?? "");
  const [education, setEducation] = useState(appliedFilters?.education ?? "");
  const [earning, setEarning] = useState(appliedFilters?.earning ?? "");

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/home");
    }
  };

  const handleReset = () => {
    setAgeRange(DEFAULT_AGE_RANGE);
    setHeightRange(DEFAULT_HEIGHT_RANGE);
    setDiet("");
    setMaritalStatus("");
    setSubCaste("");
    setManglik("");
    setCountry("");
    setState("");
    setCity("");
    setEducation("");
    setEarning("");
    setAppliedFilters(null);
    void fetchProfiles(null);
  };

  const handleApply = () => {
    const nextFilters: AppliedFilters = {
      ageRange,
      heightRange,
      diet,
      maritalStatus,
      subCaste,
      manglik,
      country,
      state,
      city,
      education,
      earning,
    };
    setAppliedFilters(nextFilters);
    void fetchProfiles(nextFilters);
    handleBack();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={handleBack}
            hitSlop={12}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Ionicons
              name="chevron-back"
              size={22}
              color={COLORS.textPrimary}
            />
          </Pressable>
          <Text style={styles.title}>Filter</Text>
        </View>

        <Pressable onPress={handleReset} hitSlop={8}>
          <Text style={styles.resetText}>Reset all</Text>
        </Pressable>
      </View>

      <ScrollView
        scrollEnabled={scrollEnabled}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <RangeSlider
          label="Age Range (Years)"
          min={18}
          max={50}
          low={ageRange[0]}
          high={ageRange[1]}
          onChange={(low, high) => setAgeRange([low, high])}
          onSlidingChange={(sliding) => setScrollEnabled(!sliding)}
        />

        <RangeSlider
          label="Height Range (Feet)"
          min={54}
          max={84}
          low={heightRange[0]}
          high={heightRange[1]}
          onChange={(low, high) => setHeightRange([low, high])}
          formatValue={formatHeightDots}
          onSlidingChange={(sliding) => setScrollEnabled(!sliding)}
        />

        <ChipGroup
          label="Diet"
          options={FILTER_DIET_OPTIONS}
          value={diet}
          onSelect={setDiet}
        />

        <ChipGroup
          label="Marital Status"
          options={FILTER_MARITAL_OPTIONS}
          value={maritalStatus}
          onSelect={setMaritalStatus}
        />

        <DropdownPicker
          label="Sub Caste"
          placeholder="Select Sub Caste"
          value={subCaste}
          options={SUB_CASTE_OPTIONS}
          onSelect={setSubCaste}
        />

        <ChipGroup
          label="Manglik"
          options={MANGLIK_OPTIONS}
          value={manglik}
          onSelect={setManglik}
        />

        <DropdownPicker
          label="Country"
          placeholder="Select Country"
          value={country}
          options={COUNTRY_OPTIONS}
          onSelect={setCountry}
        />

        <DropdownPicker
          label="State"
          placeholder="Select State"
          value={state}
          options={STATE_OPTIONS}
          onSelect={setState}
        />

        <DropdownPicker
          label="City"
          placeholder="Select City"
          value={city}
          options={CITY_OPTIONS}
          onSelect={setCity}
        />

        <DropdownPicker
          label="Highest Education"
          placeholder="Select Highest Education"
          value={education}
          options={EDUCATION_OPTIONS}
          onSelect={setEducation}
        />

        <DropdownPicker
          label="Earning"
          placeholder="Select Earning"
          value={earning}
          options={FILTER_EARNING_OPTIONS}
          onSelect={setEarning}
        />
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={handleApply}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryBtnText}>Apply Filter</Text>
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
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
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
  resetText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 14,
  },
  chipSection: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textPrimary,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingTop: 12,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  primaryBtn: {
    height: 50,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});