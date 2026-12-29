import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import {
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
import { router, useLocalSearchParams } from "expo-router";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { useAiMatchStore } from "../../src/store/aiMatchStore";
import { useOnboardingStore } from "../../src/store/onboardingStore";
import { AI_QUESTIONS } from "../../src/utils/aiMatcher";

const TOTAL_QUESTIONS = AI_QUESTIONS.length;

function SparkleAccent({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.5C12.5 8 15 10.5 20.5 11C15 11.5 12.5 14 12 19.5C11.5 14 9 11.5 3.5 11C9 10.5 11.5 8 12 2.5Z"
        fill={COLORS.accent}
      />
    </Svg>
  );
}

function AiSparkleAvatar({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <Defs>
        <LinearGradient id="aiAvatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={COLORS.accent} />
          <Stop offset="100%" stopColor={COLORS.primary} />
        </LinearGradient>
      </Defs>
      <Circle cx="18" cy="18" r="18" fill="url(#aiAvatarGrad)" />
      <Path
        d="M18 10C18.5 14.5 20.5 16.5 25 17C20.5 17.5 18.5 19.5 18 24C17.5 19.5 15.5 17.5 11 17C15.5 16.5 17.5 14.5 18 10Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

export default function AiMatchQuestionsScreen() {
  const params = useLocalSearchParams<{ edit?: string }>();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const advancingRef = useRef(false);

  const fullName = useOnboardingStore((state) => state.basicInfo.fullName);
  const userGender = useOnboardingStore((state) => state.basicInfo.gender);

  const savedAnswers = useAiMatchStore((state) => state.answers);
  const setAnswer = useAiMatchStore((state) => state.setAnswer);
  const skipQuestion = useAiMatchStore((state) => state.skipQuestion);

  const [stepIndex, setStepIndex] = useState(0);
  const [draftText, setDraftText] = useState("");
  const [transcript, setTranscript] = useState<
    Array<{ id: string; question: string; answer: string }>
  >([]);

  const firstName = useMemo(() => {
    const trimmed = fullName.trim();
    return trimmed ? trimmed.split(/\s+/)[0] : "there";
  }, [fullName]);

  const partnerPronoun: "she" | "he" =
    userGender.trim().toLowerCase() === "female" ? "he" : "she";

  const activeQuestion = AI_QUESTIONS[stepIndex] ?? AI_QUESTIONS[0];
  const activePrompt = activeQuestion.prompt(partnerPronoun);
  const previousChoice =
    params.edit === "1" ? savedAnswers[activeQuestion.id] : undefined;

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 90);
    return () => clearTimeout(timer);
  }, [stepIndex, transcript.length]);

  const advanceWithResponse = (responseLabel: string, skipped: boolean) => {
    if (advancingRef.current) return;
    advancingRef.current = true;

    if (skipped) {
      skipQuestion(activeQuestion.id);
    } else {
      setAnswer(activeQuestion.id, responseLabel);
    }

    setTranscript((prev) => [
      ...prev,
      {
        id: `${activeQuestion.id}-${Date.now()}`,
        question: activePrompt,
        answer: skipped ? "Skipped" : responseLabel,
      },
    ]);
    setDraftText("");

    if (stepIndex + 1 >= TOTAL_QUESTIONS) {
      setTimeout(() => {
        advancingRef.current = false;
        router.push("/(ai-match)/finding");
      }, 280);
      return;
    }

    setTimeout(() => {
      setStepIndex((idx) => Math.min(TOTAL_QUESTIONS - 1, idx + 1));
      advancingRef.current = false;
    }, 180);
  };

  const handleSendTyped = () => {
    const trimmed = draftText.trim();
    if (!trimmed) return;
    advanceWithResponse(trimmed, false);
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/home");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
        </Pressable>

        <View style={styles.headerTextWrap}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>AI Matchmaker</Text>
            <SparkleAccent size={16} />
          </View>
          <Text style={styles.subtitle}>
            A few questions, then your best matches
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 4 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Intro AI Message */}
          <View style={styles.aiRow}>
            <View style={styles.avatarWrap}>
              <AiSparkleAvatar size={34} />
            </View>
            <View style={styles.aiBubble}>
              <Text style={styles.aiBubbleText}>
                Hi {firstName}! I am your AI matchmaker. Answer six quick
                questions and I will find profiles that fit you and your family.
              </Text>
            </View>
          </View>

          {/* Completed Q&A pairs */}
          {transcript.map((item) => (
            <View key={item.id} style={styles.qaGroup}>
              <View style={styles.aiRow}>
                <View style={styles.avatarWrap}>
                  <AiSparkleAvatar size={34} />
                </View>
                <View style={styles.aiBubble}>
                  <Text style={styles.aiBubbleText}>{item.question}</Text>
                </View>
              </View>

              <View style={styles.userRow}>
                <View style={styles.userBubble}>
                  <Text style={styles.userBubbleText}>{item.answer}</Text>
                </View>
              </View>
            </View>
          ))}

          {/* Current AI Question + Chips */}
          <View style={styles.aiRow}>
            <View style={styles.avatarWrap}>
              <AiSparkleAvatar size={34} />
            </View>
            <View style={styles.aiBubble}>
              <Text style={styles.aiBubbleText}>{activePrompt}</Text>
            </View>
          </View>

          <View style={styles.chipsWrap}>
            {activeQuestion.chips.map((chip) => {
              const isPrevious = previousChoice === chip;
              return (
                <Pressable
                  key={chip}
                  onPress={() => advanceWithResponse(chip, false)}
                  style={({ pressed }) => [
                    styles.chip,
                    isPrevious && styles.chipPrevious,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.chipText}>{chip}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Bottom Input Bar */}
        <View style={styles.composerBar}>
          <View style={styles.composerRow}>
            <TextInput
              value={draftText}
              onChangeText={setDraftText}
              onSubmitEditing={handleSendTyped}
              placeholder="Type your own answer"
              placeholderTextColor={COLORS.placeholder}
              returnKeyType="send"
              style={styles.composerInput}
            />
            <Pressable
              onPress={handleSendTyped}
              disabled={!draftText.trim()}
              accessibilityRole="button"
              accessibilityLabel="Send answer"
              style={({ pressed }) => [
                styles.sendBtn,
                !draftText.trim() && styles.sendBtnDisabled,
                pressed && draftText.trim().length > 0 && styles.pressed,
              ]}
            >
              <Ionicons name="paper-plane-outline" size={19} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={styles.privacyRow}>
            <Text style={styles.privacyText}>Your answers stay private. </Text>
            <Pressable
              onPress={() => advanceWithResponse("", true)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Skip this question"
            >
              <Text style={styles.skipLink}>Skip this question</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const serifFont = Platform.select({ ios: "Georgia", android: "serif" });

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  title: {
    fontSize: 21,
    fontWeight: "700",
    fontFamily: serifFont,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  chatContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 14,
  },
  qaGroup: {
    gap: 14,
  },
  aiRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  avatarWrap: {
    marginTop: 2,
  },
  aiBubble: {
    flex: 1,
    maxWidth: "82%",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    borderTopLeftRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  aiBubbleText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  userRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  userBubble: {
    maxWidth: "78%",
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    borderTopRightRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  userBubbleText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingLeft: 44,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: "#F29D67",
    backgroundColor: COLORS.surface,
  },
  chipPrevious: {
    backgroundColor: COLORS.noticeBg,
    borderColor: COLORS.accent,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#C44E0E",
  },
  composerBar: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
  },
  composerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  composerInput: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 18,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    opacity: 0.72,
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
  },
  privacyText: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  skipLink: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#C44E0E",
  },
  pressed: {
    opacity: 0.84,
  },
});