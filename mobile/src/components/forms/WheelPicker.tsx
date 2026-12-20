import {
  type ComponentRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADIUS, SPACING } from "../../constants/theme";

export const WHEEL_ITEM_HEIGHT = 44;

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.min(Math.max(index, 0), length - 1);
}

interface WheelColumnProps {
  items: readonly string[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  visibleRows?: 3 | 5;
  flex?: number;
}

export function WheelColumn({
  items,
  selectedIndex,
  onSelectIndex,
  visibleRows = 3,
  flex = 1,
}: WheelColumnProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const initializedRef = useRef(false);
  const lastCommittedRef = useRef(selectedIndex);

  const padRows = Math.floor(visibleRows / 2);
  const safeIndex = clampIndex(selectedIndex, items.length);

  // Sync programmatic changes (e.g., clamping Feb 31 -> Feb 28) without fighting user drags
  useEffect(() => {
    if (!initializedRef.current) return;
    if (safeIndex !== lastCommittedRef.current) {
      lastCommittedRef.current = safeIndex;
      scrollRef.current?.scrollTo({
        y: safeIndex * WHEEL_ITEM_HEIGHT,
        animated: true,
      });
    }
  }, [safeIndex]);

  const commitOffset = (offsetY: number) => {
    const nextIndex = clampIndex(
      Math.round(offsetY / WHEEL_ITEM_HEIGHT),
      items.length
    );
    lastCommittedRef.current = nextIndex;
    if (nextIndex !== selectedIndex) {
      onSelectIndex(nextIndex);
    }
  };

  const handleLayout = () => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    lastCommittedRef.current = safeIndex;
    scrollRef.current?.scrollTo({
      y: safeIndex * WHEEL_ITEM_HEIGHT,
      animated: false,
    });
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    commitOffset(e.nativeEvent.contentOffset.y);
  };

  const handleScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const velocityY = e.nativeEvent.velocity?.y ?? 0;
    if (Math.abs(velocityY) < 0.05) {
      commitOffset(e.nativeEvent.contentOffset.y);
    }
  };

  const handleTapItem = (index: number) => {
    lastCommittedRef.current = index;
    scrollRef.current?.scrollTo({
      y: index * WHEEL_ITEM_HEIGHT,
      animated: true,
    });
    onSelectIndex(index);
  };

  return (
    <View style={[styles.column, { flex, height: visibleRows * WHEEL_ITEM_HEIGHT }]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        bounces={false}
        nestedScrollEnabled
        onLayout={handleLayout}
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollEndDrag={handleScrollEndDrag}
        contentContainerStyle={{
          paddingVertical: padRows * WHEEL_ITEM_HEIGHT,
        }}
      >
        {items.map((item, index) => {
          const isSelected = index === safeIndex;
          return (
            <Pressable
              key={`${item}-${index}`}
              onPress={() => handleTapItem(index)}
              style={styles.itemRow}
            >
              <Text
                numberOfLines={1}
                style={[styles.itemText, isSelected && styles.itemTextSelected]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

interface WheelSheetContainerProps {
  visible: boolean;
  title: string;
  visibleRows?: 3 | 5;
  onClose: () => void;
  onSave: () => void;
  saveLabel?: string;
  children: ReactNode;
}

export function WheelSheetContainer({
  visible,
  title,
  visibleRows = 3,
  onClose,
  onSave,
  saveLabel = "Save",
  children,
}: WheelSheetContainerProps) {
  if (!visible) return null;

  const padRows = Math.floor(visibleRows / 2);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.sheetTitle}>{title}</Text>

          <View
            style={[
              styles.wheelArea,
              { height: visibleRows * WHEEL_ITEM_HEIGHT },
            ]}
          >
            <View
              pointerEvents="none"
              style={[
                styles.highlightBand,
                { top: padRows * WHEEL_ITEM_HEIGHT },
              ]}
            />
            <View style={styles.columnsRow}>{children}</View>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={onSave}
              accessibilityRole="button"
              accessibilityLabel={saveLabel}
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.saveBtnText}>{saveLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

interface WheelPickerModalProps {
  visible: boolean;
  title: string;
  options: readonly string[];
  value: string;
  onClose: () => void;
  onSave: (value: string) => void;
}

export function WheelPickerModal({
  visible,
  title,
  options,
  value,
  onClose,
  onSave,
}: WheelPickerModalProps) {
  const [draftIndex, setDraftIndex] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const found = options.indexOf(value);
    setDraftIndex(found >= 0 ? found : 0);
  }, [visible, value, options]);

  const handleSave = () => {
    const picked = options[clampIndex(draftIndex, options.length)];
    if (picked !== undefined) {
      onSave(picked);
    }
    onClose();
  };

  return (
    <WheelSheetContainer
      visible={visible}
      title={title}
      visibleRows={3}
      onClose={onClose}
      onSave={handleSave}
    >
      <WheelColumn
        items={options}
        selectedIndex={draftIndex}
        onSelectIndex={setDraftIndex}
        visibleRows={3}
      />
    </WheelSheetContainer>
  );
}

interface WheelSelectFieldProps {
  label: string;
  pickerTitle?: string;
  required?: boolean;
  placeholder: string;
  value: string;
  options: readonly string[];
  onSelect: (value: string) => void;
  containerStyle?: StyleProp<ViewStyle>;
}

export function WheelSelectField({
  label,
  pickerTitle,
  required = false,
  placeholder,
  value,
  options,
  onSelect,
  containerStyle,
}: WheelSelectFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.asterisk}>*</Text> : null}
      </Text>

      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        style={({ pressed }) => [
          styles.trigger,
          open && styles.triggerActive,
          pressed && styles.pressed,
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.triggerText, !value && styles.placeholderText]}
        >
          {value || placeholder}
        </Text>
        <Ionicons name="caret-down" size={12} color={COLORS.textPrimary} />
      </Pressable>

      <WheelPickerModal
        visible={open}
        title={pickerTitle ?? label}
        options={options}
        value={value}
        onClose={() => setOpen(false)}
        onSave={onSelect}
      />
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
  triggerActive: {
    borderColor: COLORS.accent,
  },
  triggerText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  placeholderText: {
    color: COLORS.placeholder,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(31, 22, 23, 0.35)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.lg,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  wheelArea: {
    position: "relative",
    justifyContent: "center",
  },
  highlightBand: {
    position: "absolute",
    left: 0,
    right: 0,
    height: WHEEL_ITEM_HEIGHT,
    backgroundColor: COLORS.noticeBg,
  },
  columnsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
  },
  column: {
    overflow: "hidden",
  },
  itemRow: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  itemText: {
    fontSize: 14,
    fontWeight: "400",
    color: COLORS.textSecondary,
  },
  itemTextSelected: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  saveBtn: {
    height: 48,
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