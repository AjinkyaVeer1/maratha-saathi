import { useRef, useState } from "react";
import { PanResponder, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../constants/theme";

const THUMB_SIZE = 18;

interface RangeSliderProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  low: number;
  high: number;
  onChange: (low: number, high: number) => void;
  formatValue?: (value: number) => string;
  onSlidingChange?: (sliding: boolean) => void;
}

export function RangeSlider({
  label,
  min,
  max,
  step = 1,
  low,
  high,
  onChange,
  formatValue = (v) => String(v),
  onSlidingChange,
}: RangeSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);

  const trackWidthRef = useRef(0);
  const minRef = useRef(min);
  const maxRef = useRef(max);
  const stepRef = useRef(step);
  const lowRef = useRef(low);
  const highRef = useRef(high);
  const onChangeRef = useRef(onChange);
  const onSlidingRef = useRef(onSlidingChange);

  minRef.current = min;
  maxRef.current = max;
  stepRef.current = step;
  lowRef.current = low;
  highRef.current = high;
  onChangeRef.current = onChange;
  onSlidingRef.current = onSlidingChange;

  const lowStartRef = useRef(low);
  const highStartRef = useRef(high);

  const lowResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        lowStartRef.current = lowRef.current;
        onSlidingRef.current?.(true);
      },
      onPanResponderMove: (_, gestureState) => {
        const width = trackWidthRef.current;
        if (width <= 0) return;
        const range = maxRef.current - minRef.current;
        const raw = lowStartRef.current + (gestureState.dx / width) * range;
        const snapped = Math.round(raw / stepRef.current) * stepRef.current;
        const clamped = Math.min(
          Math.max(snapped, minRef.current),
          highRef.current - stepRef.current
        );
        if (clamped !== lowRef.current) {
          onChangeRef.current(clamped, highRef.current);
        }
      },
      onPanResponderRelease: () => onSlidingRef.current?.(false),
      onPanResponderTerminate: () => onSlidingRef.current?.(false),
    })
  ).current;

  const highResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        highStartRef.current = highRef.current;
        onSlidingRef.current?.(true);
      },
      onPanResponderMove: (_, gestureState) => {
        const width = trackWidthRef.current;
        if (width <= 0) return;
        const range = maxRef.current - minRef.current;
        const raw = highStartRef.current + (gestureState.dx / width) * range;
        const snapped = Math.round(raw / stepRef.current) * stepRef.current;
        const clamped = Math.max(
          Math.min(snapped, maxRef.current),
          lowRef.current + stepRef.current
        );
        if (clamped !== highRef.current) {
          onChangeRef.current(lowRef.current, clamped);
        }
      },
      onPanResponderRelease: () => onSlidingRef.current?.(false),
      onPanResponderTerminate: () => onSlidingRef.current?.(false),
    })
  ).current;

  const range = Math.max(max - min, 1);
  const lowX = trackWidth > 0 ? ((low - min) / range) * trackWidth : 0;
  const highX = trackWidth > 0 ? ((high - min) / range) * trackWidth : 0;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <View
        style={styles.trackArea}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          trackWidthRef.current = w;
          setTrackWidth(w);
        }}
      >
        <View style={styles.trackBg} />

        {trackWidth > 0 ? (
          <>
            <View
              style={[
                styles.trackActive,
                { left: lowX, width: Math.max(highX - lowX, 0) },
              ]}
            />

            <View
              {...lowResponder.panHandlers}
              hitSlop={{ top: 14, bottom: 14, left: 12, right: 12 }}
              style={[styles.thumb, { left: lowX - THUMB_SIZE / 2 }]}
            />

            <View
              {...highResponder.panHandlers}
              hitSlop={{ top: 14, bottom: 14, left: 12, right: 12 }}
              style={[styles.thumb, { left: highX - THUMB_SIZE / 2 }]}
            />

            <Text style={[styles.valueLabel, { left: lowX - 20 }]}>
              {formatValue(low)}
            </Text>
            <Text style={[styles.valueLabel, { left: highX - 20 }]}>
              {formatValue(high)}
            </Text>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  trackArea: {
    height: 44,
    justifyContent: "flex-start",
    paddingTop: 10,
    marginHorizontal: THUMB_SIZE / 2,
    position: "relative",
  },
  trackBg: {
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.accentDisabled,
  },
  trackActive: {
    position: "absolute",
    top: 10,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.accent,
  },
  thumb: {
    position: "absolute",
    top: 10 + 1.5 - THUMB_SIZE / 2,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  valueLabel: {
    position: "absolute",
    top: 24,
    width: 40,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
});