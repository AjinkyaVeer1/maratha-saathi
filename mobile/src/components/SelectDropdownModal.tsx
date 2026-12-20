import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants/theme";

const ITEM_HEIGHT = 46;
const VISIBLE_ROWS = 3;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS;

interface SelectTriggerProps {
  label: string;
  required?: boolean;
  value: string;
  placeholder: string;
  error?: string;
  dimmed?: boolean;
  onPress: () => void;
}

export function SelectTrigger({
  label,
  required = true,
  value,
  placeholder,
  error,
  dimmed = false,
  onPress,
}: SelectTriggerProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.asterisk}>*</Text> : null}
      </Text>

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label} dropdown`}
        style={({ pressed }) => [
          styles.trigger,
          dimmed && styles.triggerDimmed,
          error ? styles.triggerError : null,
          pressed && styles.pressed,
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.triggerText,
            !value && styles.placeholderText,
            dimmed && !value && styles.dimmedText,
          ]}
        >
          {value || placeholder}
        </Text>
        <Ionicons
          name="caret-down"
          size={13}
          color={dimmed ? "#9A9089" : "#2B2420"}
        />
      </Pressable>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

interface SelectDropdownModalProps {
  visible: boolean;
  title: string;
  options: readonly string[];
  selectedValue: string;
  saveLabel?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export function SelectDropdownModal({
  visible,
  title,
  options,
  selectedValue,
  saveLabel = "Save",
  onSelect,
  onClose,
}: SelectDropdownModalProps) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<string>>(null);
  const draftIndexRef = useRef(0);
  const [draftIndex, setDraftIndex] = useState(0);

  const initialIndex = Math.max(0, options.indexOf(selectedValue));

  const setActiveIndex = (next: number) => {
    draftIndexRef.current = next;
    setDraftIndex((prev) => (prev === next ? prev : next));
  };

  useEffect(() => {
    if (!visible) return;

    setActiveIndex(initialIndex);

    const frame = requestAnimationFrame(() => {
      if (options.length > 0) {
        listRef.current?.scrollToOffset({
          offset: initialIndex * ITEM_HEIGHT,
          animated: false,
        });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [visible, initialIndex, options.length]);

  const syncIndexFromOffset = (offsetY: number) => {
    if (options.length === 0) return;
    const raw = Math.round(offsetY / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(options.length - 1, raw));
    setActiveIndex(clamped);
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    syncIndexFromOffset(event.nativeEvent.contentOffset.y);
  };

  const handlePressOption = (index: number) => {
    setActiveIndex(index);
    listRef.current?.scrollToOffset({
      offset: index * ITEM_HEIGHT,
      animated: true,
    });
  };

  const handleSave = () => {
    const chosen = options[draftIndexRef.current];
    if (chosen !== undefined) {
      onSelect(chosen);
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <Text style={styles.sheetTitle}>{title}</Text>

          <View style={styles.pickerContainer}>
            <View pointerEvents="none" style={styles.activeBand} />

            {visible ? (
              <FlatList
                key={`${title}-${options.length}`}
                ref={listRef}
                data={options}
                keyExtractor={(item, index) => `${item}-${index}`}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
                snapToInterval={ITEM_HEIGHT}
                snapToAlignment="start"
                decelerationRate="fast"
                scrollEventThrottle={16}
                initialNumToRender={20}
                maxToRenderPerBatch={20}
                windowSize={5}
                initialScrollIndex={options.length > 0 ? initialIndex : undefined}
                contentContainerStyle={styles.listContent}
                getItemLayout={(_, index) => ({
                  length: ITEM_HEIGHT,
                  offset: ITEM_HEIGHT * index,
                  index,
                })}
                onScrollToIndexFailed={({ index }) => {
                  setTimeout(() => {
                    listRef.current?.scrollToOffset({
                      offset: index * ITEM_HEIGHT,
                      animated: false,
                    });
                  }, 50);
                }}
                onScroll={handleScroll}
                onScrollEndDrag={handleScroll}
                onMomentumScrollEnd={handleScroll}
                renderItem={({ item, index }) => {
                  const isActive = index === draftIndex;
                  return (
                    <Pressable
                      onPress={() => handlePressOption(index)}
                      style={styles.optionRow}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.optionText,
                          isActive && styles.optionTextActive,
                        ]}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            ) : null}
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={handleSave}
              disabled={options.length === 0}
              accessibilityRole="button"
              accessibilityLabel={saveLabel}
              style={({ pressed }) => [
                styles.saveBtn,
                options.length === 0 && styles.saveBtnDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.saveBtnText}>{saveLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
  trigger: {
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  triggerDimmed: {
    backgroundColor: "#F5F2EE",
  },
  triggerError: {
    borderColor: "#E03B24",
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.textPrimary,
  },
  placeholderText: {
    fontWeight: "400",
    color: "#7E7670",
  },
  dimmedText: {
    color: "#9A9089",
  },
  errorText: {
    fontSize: 11.5,
    color: "#C44106",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.28)",
    justifyContent: "flex-end",
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 22,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1A1512",
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  pickerContainer: {
    height: PICKER_HEIGHT,
    position: "relative",
    overflow: "hidden",
  },
  activeBand: {
    position: "absolute",
    top: ITEM_HEIGHT,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    backgroundColor: "#FFF1E8",
  },
  listContent: {
    paddingVertical: ITEM_HEIGHT,
  },
  optionRow: {
    height: ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "transparent",
  },
  optionText: {
    fontSize: 14,
    fontWeight: "400",
    color: "#231F1C",
    textAlign: "center",
  },
  optionTextActive: {
    fontWeight: "500",
    color: "#1A1512",
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  saveBtn: {
    height: 48,
    borderRadius: 8,
    backgroundColor: "#FF6B1A",
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: 14.5,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: {
    opacity: 0.85,
  },
});