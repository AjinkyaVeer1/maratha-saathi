import { create } from "zustand";
import {
  type AiMatchPreferences,
  type AiMatchResult,
  type AiQuestionId,
  applyAnswerToPreferences,
  buildSummaryChips,
  EMPTY_AI_PREFERENCES,
} from "../utils/aiMatcher";

interface AiMatchState {
  answers: Partial<Record<AiQuestionId, string>>;
  skipped: Partial<Record<AiQuestionId, boolean>>;
  preferences: AiMatchPreferences;
  results: AiMatchResult[];
  hasCompletedSession: boolean;

  setAnswer: (questionId: AiQuestionId, rawText: string) => void;
  skipQuestion: (questionId: AiQuestionId) => void;
  setResults: (results: AiMatchResult[]) => void;
  resetSession: () => void;
  getSummaryChips: () => string[];
}

export const useAiMatchStore = create<AiMatchState>((set, get) => ({
  answers: {},
  skipped: {},
  preferences: { ...EMPTY_AI_PREFERENCES },
  results: [],
  hasCompletedSession: false,

  setAnswer: (questionId, rawText) =>
    set((state) => ({
      answers: { ...state.answers, [questionId]: rawText.trim() },
      skipped: { ...state.skipped, [questionId]: false },
      preferences: applyAnswerToPreferences(
        state.preferences,
        questionId,
        rawText
      ),
    })),

  skipQuestion: (questionId) =>
    set((state) => {
      const nextAnswers = { ...state.answers };
      delete nextAnswers[questionId];
      return {
        answers: nextAnswers,
        skipped: { ...state.skipped, [questionId]: true },
      };
    }),

  setResults: (results) => set({ results, hasCompletedSession: true }),

  resetSession: () =>
    set({
      answers: {},
      skipped: {},
      preferences: { ...EMPTY_AI_PREFERENCES },
      results: [],
      hasCompletedSession: false,
    }),

  getSummaryChips: () => buildSummaryChips(get().preferences),
}));