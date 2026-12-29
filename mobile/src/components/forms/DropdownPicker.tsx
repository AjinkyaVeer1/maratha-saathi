import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADIUS } from "../../constants/theme";

interface DropdownPickerProps {
  label?: string;
  required?: boolean;
  placeholder: string;
  value: string;
  options: readonly string[];
  onSelect: (value: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  maxListHeight?: number;
  emptyText?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export function DropdownPicker({
  label,
  required = false,
  placeholder,
  value,
  options,
  onSelect,
  searchable = false,
  searchPlaceholder = "Search...",
  maxListHeight = 260,
  emptyText = "No matches found",
  error,
  containerStyle,
}: DropdownPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!searchable || !trimmed) return options;
    return options.filter((item) => item.toLowerCase().includes(trimmed));
  }, [options, query, searchable]);

  const toggleOpen = () => {
    setOpen((prev) => {
      if (prev) setQuery("");
      return !prev;
    });
  };

  const handleSelect = (item: string) => {
    onSelect(item);
    setOpen(false);
    setQuery("");
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.asterisk}>*</Text> : null}
        </Text>
      ) : null}

      <Pressable
        onPress={toggleOpen}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${label ?? placeholder}: ${value || placeholder}`}
        style={({ pressed }) => [
          styles.trigger,
          open && styles.triggerOpen,
          Boolean(error) && !open && styles.triggerError,
          pressed && styles.pressed,
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.triggerText, !value && styles.placeholderText]}
        >
          {open && !value ? placeholder : value || placeholder}
        </Text>
        <Ionicons
          name={open ? "caret-up" : "caret-down"}
          size={12}
          color={COLORS.textPrimary}
        />
      </Pressable>

      {open ? (
        <View style={styles.panel}>
          {searchable ? (
            <View style={styles.searchRow}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder}
                placeholderTextColor={COLORS.placeholder}
                autoCorrect={false}
                style={styles.searchInput}
              />
              <Ionicons
                name="search-outline"
                size={18}
                color={COLORS.textPrimary}
              />
            </View>
          ) : null}

          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={filteredOptions.length > 5}
            style={{ maxHeight: maxListHeight }}
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((item, index) => {
                const selected = item === value;
                const isFirstRow = index === 0 && !searchable;
                return (
                  <Pressable
                    key={item}
                    onPress={() => handleSelect(item)}
                    style={({ pressed }) => [
                      styles.optionRow,
                      !isFirstRow && styles.optionDivider,
                      selected && styles.optionSelected,
                      pressed && styles.optionPressed,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.optionText,
                        selected && styles.optionTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })
            ) : (
              <View style={[styles.optionRow, searchable && styles.optionDivider]}>
                <Text style={styles.emptyText}>{emptyText}</Text>
              </View>
            )}
          </ScrollView>
        </View>
      ) : null}

      {error && !open ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  asterisk: {
    color: COLORS.error,
  },
  trigger: {
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    gap: 8,
  },
  triggerOpen: {
    borderColor: COLORS.textPrimary,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  triggerError: {
    borderColor: COLORS.error,
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  placeholderText: {
    color: COLORS.placeholder,
  },
  pressed: {
    opacity: 0.85,
  },
  panel: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: COLORS.textPrimary,
    borderBottomLeftRadius: RADIUS.sm,
    borderBottomRightRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    overflow: "hidden",
  },
  searchRow: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.inputBorder,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 6,
  },
  optionRow: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  optionDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.inputBorder,
  },
  optionSelected: {
    backgroundColor: COLORS.cardSelectedBg,
  },
  optionPressed: {
    backgroundColor: COLORS.illustrationBg,
  },
  optionText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  optionTextSelected: {
    fontWeight: "600",
    color: COLORS.primary,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  errorText: {
    fontSize: 11.5,
    color: COLORS.error,
    marginTop: 4,
  },
});