import { type ComponentRef, useEffect, useRef, useState } from "react";
import {
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, RADIUS } from "../../constants/theme";

const ITEM_HEIGHT = 48;

interface ReportIssueModalProps {
  visible: boolean;
  value?: string;
  options: readonly string[];
  title?: string;
  onClose: () => void;
  onSave: (selected: string) => void;
}

export function ReportIssueModal({
  visible,
  value,
  options,
  title = "Report an Issue",
  onClose,
  onSave,
}: ReportIssueModalProps) {
  const insets = useSafeAreaInsets();
const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);  const currentIndexRef = useRef(0);
  const hasScrolledOnOpenRef = useRef(false);

  const getInitialIndex = () => {
    if (options.length === 0) return 0;
    const matchIndex = value ? options.indexOf(value) : -1;
    if (matchIndex >= 0) return matchIndex;
    return Math.min(1, options.length - 1);
  };

  const [selectedIndex, setSelectedIndex] = useState(getInitialIndex);

  useEffect(() => {
    if (!visible) {
      hasScrolledOnOpenRef.current = false;
      return;
    }

    const initial = getInitialIndex();
    currentIndexRef.current = initial;
    setSelectedIndex(initial);

    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: initial * ITEM_HEIGHT,
        animated: false,
      });
      hasScrolledOnOpenRef.current = true;
    }, 0);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, value, options]);

  const clampIndex = (rawIndex: number) =>
    Math.max(0, Math.min(options.length - 1, rawIndex));

  const syncIndexFromOffset = (offsetY: number) => {
    const next = clampIndex(Math.round(offsetY / ITEM_HEIGHT));
    currentIndexRef.current = next;
    setSelectedIndex((prev) => (prev === next ? prev : next));
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    syncIndexFromOffset(event.nativeEvent.contentOffset.y);
  };

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    syncIndexFromOffset(event.nativeEvent.contentOffset.y);
  };

  const handleRowPress = (index: number) => {
    const target = clampIndex(index);
    currentIndexRef.current = target;
    setSelectedIndex(target);
    scrollRef.current?.scrollTo({
      y: target * ITEM_HEIGHT,
      animated: true,
    });
  };

  const handleSave = () => {
    if (options.length === 0) return;
    const chosen = options[clampIndex(currentIndexRef.current)];
    onSave(chosen);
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
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close report issue sheet"
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <Text style={styles.title}>{title}</Text>

          <View style={styles.pickerContainer}>
            {/* Full-width center selection highlight */}
            <View pointerEvents="none" style={styles.highlightBand} />

            <ScrollView
              ref={scrollRef}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              scrollEventThrottle={16}
              bounces={false}
              onLayout={() => {
                if (visible && !hasScrolledOnOpenRef.current) {
                  scrollRef.current?.scrollTo({
                    y: currentIndexRef.current * ITEM_HEIGHT,
                    animated: false,
                  });
                  hasScrolledOnOpenRef.current = true;
                }
              }}
              onScroll={handleScroll}
              onMomentumScrollEnd={handleMomentumScrollEnd}
              contentContainerStyle={styles.scrollContent}
            >
              {options.map((option, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <Pressable
                    key={option}
                    onPress={() => handleRowPress(index)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    style={styles.itemRow}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.itemText,
                        isSelected && styles.itemTextSelected,
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={handleSave}
              accessibilityRole="button"
              accessibilityLabel="Save selected issue"
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.saveBtnText}>Save</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 22,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    paddingHorizontal: 20,
    marginBottom: 14,
    letterSpacing: -0.2,
  },
  pickerContainer: {
    height: ITEM_HEIGHT * 3,
    position: "relative",
    overflow: "hidden",
  },
  highlightBand: {
    position: "absolute",
    top: ITEM_HEIGHT,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    backgroundColor: COLORS.noticeBg,
  },
  scrollContent: {
    paddingVertical: ITEM_HEIGHT,
  },
  itemRow: {
    height: ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  itemText: {
    fontSize: 14,
    fontWeight: "400",
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  itemTextSelected: {
    fontWeight: "500",
    color: COLORS.textPrimary,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  saveBtn: {
    height: 50,
    borderRadius: RADIUS.sm + 2,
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