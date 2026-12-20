import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import EnglishSplashLogo from "../../../assets/images/english-splash.svg";
import MarathiSplashLogo from "../../../assets/images/marathi-splash.svg";

export type SplashLogoMode = "animated" | "english" | "marathi";

interface SplashBrandLogoProps {
  mode?: SplashLogoMode;
  width?: number;
  /** Milliseconds to keep the English wordmark visible before switching */
  englishHoldMs?: number;
  /** Called once the English -> Marathi transition finishes (animated mode) */
  onTransitionComplete?: () => void;
}

export function SplashBrandLogo({
  mode = "animated",
  width = 260,
  englishHoldMs = 1200,
  onTransitionComplete,
}: SplashBrandLogoProps) {
  const englishOpacity = useRef(
    new Animated.Value(mode === "marathi" ? 0 : 1)
  ).current;
  const marathiOpacity = useRef(
    new Animated.Value(mode === "marathi" ? 1 : 0)
  ).current;
  const marathiScale = useRef(
    new Animated.Value(mode === "marathi" ? 1 : 0.96)
  ).current;

  const boxHeight = Math.round(width * 0.24);
  const englishHeight = Math.round(width * 0.16);
  const marathiHeight = Math.round(width * 0.22);

  useEffect(() => {
    if (mode !== "animated") {
      englishOpacity.setValue(mode === "english" ? 1 : 0);
      marathiOpacity.setValue(mode === "marathi" ? 1 : 0);
      marathiScale.setValue(1);
      return;
    }

    englishOpacity.setValue(1);
    marathiOpacity.setValue(0);
    marathiScale.setValue(0.96);

    const sequence = Animated.sequence([
      Animated.delay(englishHoldMs),
      Animated.parallel([
        Animated.timing(englishOpacity, {
          toValue: 0,
          duration: 320,
          useNativeDriver: true,
        }),
        Animated.timing(marathiOpacity, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(marathiScale, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
      ]),
    ]);

    sequence.start(({ finished }) => {
      if (finished && onTransitionComplete) {
        onTransitionComplete();
      }
    });

    return () => {
      sequence.stop();
    };
  }, [
    mode,
    englishHoldMs,
    englishOpacity,
    marathiOpacity,
    marathiScale,
    onTransitionComplete,
  ]);

  return (
    <View style={[styles.container, { width, height: boxHeight }]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.layer, { opacity: englishOpacity }]}
      >
        <EnglishSplashLogo
          width={width}
          height={englishHeight}
          preserveAspectRatio="xMidYMid meet"
        />
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.layer,
          {
            opacity: marathiOpacity,
            transform: [{ scale: marathiScale }],
          },
        ]}
      >
        <MarathiSplashLogo
          width={Math.round(width * 0.94)}
          height={marathiHeight}
          preserveAspectRatio="xMidYMid meet"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  layer: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});