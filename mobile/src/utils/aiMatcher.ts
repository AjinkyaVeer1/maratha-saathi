import type { MatchProfile } from "../store/matchStore";
import { filterOppositeGenderMatches } from "./matching";

export type AiQuestionId =
  | "education"
  | "jobLocation"
  | "community"
  | "income"
  | "height"
  | "diet";

export interface AiQuestionConfig {
  id: AiQuestionId;
  prompt: (pronoun: "she" | "he") => string;
  chips: (pronoun: "she" | "he") => readonly string[];
}

export interface AiMatchPreferences {
  educationPref: "postgrad" | "engineering" | "graduate" | "custom" | "any" | null;
  educationQuery: string;
  educationLabel: string;
  jobLocationQuery: string;
  jobLocationLabel: string;
  communityPref:
    | "96kuli"
    | "maratha"
    | "kunbi"
    | "deshmukh"
    | "konkani"
    | "custom"
    | "any"
    | null;
  communityQuery: string;
  communityLabel: string;
  incomeRange: [number, number] | null;
  incomeLabel: string;
  heightRangeInches: [number, number] | null;
  heightLabel: string;
  dietPref: "veg" | "vegan" | "nonveg_ok" | "any" | null;
  dietLabel: string;
}

export interface AiMatchTag {
  label: string;
  tone: "gold" | "green" | "neutral";
}

export interface AiMatchResult {
  profile: MatchProfile;
  score: number;
  matchedCount: number;
  tags: AiMatchTag[];
  explanation: string;
}

export const EMPTY_AI_PREFERENCES: AiMatchPreferences = {
  educationPref: null,
  educationQuery: "",
  educationLabel: "",
  jobLocationQuery: "",
  jobLocationLabel: "",
  communityPref: null,
  communityQuery: "",
  communityLabel: "",
  incomeRange: null,
  incomeLabel: "",
  heightRangeInches: null,
  heightLabel: "",
  dietPref: null,
  dietLabel: "",
};

export const AI_QUESTIONS: readonly AiQuestionConfig[] = [
  {
    id: "education",
    prompt: () => "What education level do you prefer?",
    chips: () => [
      "Graduate or above",
      "Post graduate preferred",
      "Engineering / IT",
      "Any education",
    ],
  },
  {
    id: "jobLocation",
    prompt: (pronoun) => `Which job location do you prefer for ${pronoun === "he" ? "him" : "her"}?`,
    chips: () => ["Pune", "Mumbai", "Kolhapur", "Open to any city"],
  },
  {
    id: "community",
    prompt: () => "Do you have a community preference?",
    chips: () => [
      "96 Kuli Maratha",
      "Maratha",
      "Kunbi / Kunbi Tirale",
      "Open to any community",
    ],
  },
  {
    id: "income",
    prompt: () => "What annual income range are you looking for?",
    chips: () => [
      "₹5–7 Lakh",
      "₹6–10 Lakh",
      "₹10 Lakh or above",
      "No preference",
    ],
  },
  {
    id: "height",
    prompt: () => "What height range do you prefer?",
    chips: (pronoun) =>
      pronoun === "he"
        ? ["5.6 to 5.9 ft", "5.9 to 6.0 ft", "5.10 ft or above", "No preference"]
        : ["5.0 to 5.4 ft", "5.4 to 5.7 ft", "5.7 ft or above", "No preference"],
  },
  {
    id: "diet",
    prompt: () => "What diet preference works best?",
    chips: () => ["Vegetarian", "Vegan", "Non-Vegetarian ok", "No preference"],
  },
];

function getEducationTier(
  education: string
): "postgrad" | "graduate" | "other" {
  const lower = education.toLowerCase();
  if (
    /(mba|m\.?tech|m\.?sc|mca|\bmd\b|\bms\b|m\.?e\.?|pgdm|\bca\b|ph\.?d|master)/.test(
      lower
    )
  ) {
    return "postgrad";
  }
  if (
    /(\bbe\b|b\.?tech|bcs|bca|b\.?com|b\.?sc|b\.?arch|mbbs|bba|b\.?a\.)/.test(
      lower
    )
  ) {
    return "graduate";
  }
  return "other";
}

function isEngineeringOrIt(education: string): boolean {
  const lower = education.toLowerCase();
  return /(\bbe\b|b\.?tech|m\.?tech|bcs|bca|mca|computer|it\b|software)/.test(
    lower
  );
}

function parseIncomeRange(raw: string): [number, number] | null {
  const lower = raw.toLowerCase();
  const nums = (lower.match(/\d+/g) ?? []).map(Number);
  if (nums.length === 0) return null;

  if (nums.length >= 2) {
    const min = Math.min(nums[0], nums[1]);
    const max = Math.max(nums[0], nums[1]);
    return [min, max];
  }

  const single = nums[0];
  if (/(under|below|less|up to|upto|max)/.test(lower)) {
    return [0, single];
  }
  return [single, Infinity];
}

function parseHeightTokensInches(raw: string): number[] {
  const matches = [
    ...raw.matchAll(/(?:^|[^\d.])([4-7])(?:\s*(?:'|\.)\s*(\d{1,2}))?(?!\d)/g),
  ];
  const inchesList: number[] = [];

  for (const match of matches) {
    const feet = Number(match[1]);
    const inches = match[2] !== undefined ? Number(match[2]) : 0;
    if (feet >= 4 && feet <= 7 && inches >= 0 && inches <= 11) {
      inchesList.push(feet * 12 + inches);
    }
  }
  return inchesList;
}

function shortCity(city: string): string {
  if (city.toLowerCase().includes("sambhaji")) return "Sambhajinagar";
  return city;
}

export function applyAnswerToPreferences(
  current: AiMatchPreferences,
  questionId: AiQuestionId,
  rawText: string
): AiMatchPreferences {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const next: AiMatchPreferences = { ...current };

  if (questionId === "education") {
    if (/(any|no preference|open|doesn't matter)/.test(lower)) {
      next.educationPref = "any";
      next.educationQuery = "";
      next.educationLabel = "Any education";
    } else if (/(post|master|mba|m\.?tech|m\.?sc|mca|\bmd\b|\bca\b)/.test(lower)) {
      next.educationPref = "postgrad";
      next.educationQuery = /(mba|m\.?tech|m\.?sc|mca|\bmd\b|\bca\b)/.test(lower)
        ? lower
        : "";
      next.educationLabel = text;
    } else if (/(engineer|\bit\b|b\.?tech|bcs|bca|computer)/.test(lower)) {
      next.educationPref = "engineering";
      next.educationQuery = "";
      next.educationLabel = "Engineering / IT";
    } else if (lower.includes("graduate")) {
      next.educationPref = "graduate";
      next.educationQuery = "";
      next.educationLabel = "Graduate or above";
    } else {
      next.educationPref = "custom";
      next.educationQuery = lower;
      next.educationLabel = text;
    }
    return next;
  }

  if (questionId === "jobLocation") {
    if (/(any|open|anywhere|no preference)/.test(lower)) {
      next.jobLocationQuery = "";
      next.jobLocationLabel = "Any job location";
    } else if (lower.includes("pune")) {
      next.jobLocationQuery = "pune";
      next.jobLocationLabel = "Pune";
    } else if (lower.includes("mumbai")) {
      next.jobLocationQuery = "mumbai";
      next.jobLocationLabel = "Mumbai";
    } else if (lower.includes("kolhapur")) {
      next.jobLocationQuery = "kolhapur";
      next.jobLocationLabel = "Kolhapur";
    } else {
      next.jobLocationQuery = lower;
      next.jobLocationLabel = text;
    }
    return next;
  }

  if (questionId === "community") {
    if (/(any|open|no preference)/.test(lower)) {
      next.communityPref = "any";
      next.communityQuery = "";
      next.communityLabel = "Any community";
    } else if (lower.includes("96")) {
      next.communityPref = "96kuli";
      next.communityQuery = "";
      next.communityLabel = "96 Kuli Maratha";
    } else if (lower.includes("kunbi")) {
      next.communityPref = "kunbi";
      next.communityQuery = "";
      next.communityLabel = "Kunbi / Kunbi Tirale";
    } else if (lower.includes("deshmukh")) {
      next.communityPref = "deshmukh";
      next.communityQuery = "";
      next.communityLabel = "Deshmukh Maratha";
    } else if (lower.includes("konkani")) {
      next.communityPref = "konkani";
      next.communityQuery = "";
      next.communityLabel = "Konkani Maratha";
    } else if (lower.includes("maratha")) {
      next.communityPref = "maratha";
      next.communityQuery = "";
      next.communityLabel = "Maratha";
    } else {
      next.communityPref = "custom";
      next.communityQuery = lower;
      next.communityLabel = text;
    }
    return next;
  }

  if (questionId === "income") {
    if (/(any|no preference|open)/.test(lower)) {
      next.incomeRange = null;
      next.incomeLabel = "Any income";
    } else {
      next.incomeRange = parseIncomeRange(text);
      next.incomeLabel = text;
    }
    return next;
  }

  if (questionId === "height") {
    if (/(any|no preference|open)/.test(lower)) {
      next.heightRangeInches = null;
      next.heightLabel = "Any height";
      return next;
    }

    const tokens = parseHeightTokensInches(lower);
    if (tokens.length >= 2) {
      next.heightRangeInches = [Math.min(tokens[0], tokens[1]), Math.max(tokens[0], tokens[1])];
    } else if (tokens.length === 1) {
      if (/(above|more|tall|over|\+)/.test(lower)) {
        next.heightRangeInches = [tokens[0], 84];
      } else if (/(under|below|less|short)/.test(lower)) {
        next.heightRangeInches = [48, tokens[0]];
      } else {
        next.heightRangeInches = [Math.max(48, tokens[0] - 2), tokens[0] + 2];
      }
    } else {
      next.heightRangeInches = null;
    }
    next.heightLabel = text;
    return next;
  }

  if (questionId === "diet") {
    if (/(any|no preference|open)/.test(lower)) {
      next.dietPref = "any";
      next.dietLabel = "Any diet";
    } else if (/(non[\s-]?veg)/.test(lower)) {
      next.dietPref = "nonveg_ok";
      next.dietLabel = "Non-Vegetarian ok";
    } else if (lower.includes("vegan")) {
      next.dietPref = "vegan";
      next.dietLabel = "Vegan";
    } else {
      next.dietPref = "veg";
      next.dietLabel = "Vegetarian";
    }
    return next;
  }

  return next;
}

export function buildSummaryChips(prefs: AiMatchPreferences): string[] {
  const chips: string[] = [];
  if (prefs.educationLabel) chips.push(prefs.educationLabel);
  if (prefs.jobLocationLabel) chips.push(prefs.jobLocationLabel);
  if (prefs.communityLabel) chips.push(prefs.communityLabel);
  if (prefs.incomeLabel) chips.push(prefs.incomeLabel);
  if (prefs.heightLabel) chips.push(prefs.heightLabel);
  if (prefs.dietLabel) chips.push(prefs.dietLabel);
  return chips;
}

export function computeAiMatches(
  allProfiles: MatchProfile[],
  prefs: AiMatchPreferences,
  currentUserGender?: string | null
): AiMatchResult[] {
  const oppositePool = currentUserGender?.trim()
    ? filterOppositeGenderMatches(allProfiles, currentUserGender)
    : allProfiles;
  const candidatePool = oppositePool.length > 0 ? oppositePool : allProfiles;

  const ranked: AiMatchResult[] = candidatePool.map((profile) => {
    let total = 0;
    let matchedCount = 0;
    const matchedReasons: string[] = [];
    const mismatchNotes: string[] = [];
    const tags: AiMatchTag[] = [];

    // 1. Education (20 pts)
    const tier = getEducationTier(profile.education);
    const eduLower = profile.education.toLowerCase();
    const eduLabelShort =
      tier === "postgrad"
        ? "Post graduate"
        : tier === "graduate"
          ? "Graduate"
          : profile.education.split(",")[0];
    let eduMatched = false;

    if (!prefs.educationPref || prefs.educationPref === "any") {
      total += 20;
      eduMatched = true;
    } else if (prefs.educationPref === "postgrad") {
      if (prefs.educationQuery && eduLower.includes(prefs.educationQuery)) {
        total += 20;
        eduMatched = true;
        matchedReasons.push(`education (${profile.education})`);
      } else if (tier === "postgrad") {
        total += 20;
        eduMatched = true;
        matchedReasons.push(`education (${profile.education})`);
      } else if (tier === "graduate") {
        total += 12;
        mismatchNotes.push(`${profile.education} rather than post graduate`);
      } else {
        total += 6;
      }
    } else if (prefs.educationPref === "engineering") {
      if (isEngineeringOrIt(profile.education)) {
        total += 20;
        eduMatched = true;
        matchedReasons.push(`education (${profile.education})`);
      } else if (tier === "postgrad" || tier === "graduate") {
        total += 11;
      } else {
        total += 6;
      }
    } else if (prefs.educationPref === "graduate") {
      if (tier === "graduate" || tier === "postgrad") {
        total += 20;
        eduMatched = true;
        matchedReasons.push(`education (${profile.education})`);
      } else {
        total += 8;
      }
    } else if (prefs.educationPref === "custom") {
      if (prefs.educationQuery && eduLower.includes(prefs.educationQuery)) {
        total += 20;
        eduMatched = true;
        matchedReasons.push(`education (${profile.education})`);
      } else {
        total += 9;
      }
    }

    if (eduMatched && prefs.educationPref && prefs.educationPref !== "any") {
      matchedCount += 1;
    }
    tags.push({
      label: eduLabelShort,
      tone:
        eduMatched && prefs.educationPref && prefs.educationPref !== "any"
          ? "green"
          : "neutral",
    });

    // 2. Job Location (20 pts)
    const jobText = (profile.jobLocation ?? profile.workCity).toLowerCase();
    const workCityShort = shortCity(profile.workCity);
    const homeLower = profile.city.toLowerCase();
    let jobMatched = false;

    if (!prefs.jobLocationQuery) {
      total += 20;
      jobMatched = true;
    } else if (jobText.includes(prefs.jobLocationQuery)) {
      total += 20;
      jobMatched = true;
      matchedCount += 1;
      matchedReasons.push(`job location (${profile.jobLocation ?? profile.workCity})`);
    } else if (homeLower.includes(prefs.jobLocationQuery)) {
      total += 12;
      mismatchNotes.push(`works in ${workCityShort}`);
    } else {
      total += 6;
      mismatchNotes.push(`works in ${workCityShort}`);
    }

    tags.push({
      label: `Works in ${workCityShort}`,
      tone: jobMatched && Boolean(prefs.jobLocationQuery) ? "green" : "neutral",
    });

    // 3. Community (20 pts)
    const subLower = profile.subCaste.toLowerCase();
    let communityMatched = false;

    if (!prefs.communityPref || prefs.communityPref === "any") {
      total += 20;
      communityMatched = true;
    } else if (prefs.communityPref === "96kuli" && subLower.includes("96 kuli")) {
      total += 20;
      communityMatched = true;
    } else if (prefs.communityPref === "kunbi" && subLower.includes("kunbi")) {
      total += 20;
      communityMatched = true;
    } else if (
      prefs.communityPref === "deshmukh" &&
      subLower.includes("deshmukh")
    ) {
      total += 20;
      communityMatched = true;
    } else if (
      prefs.communityPref === "konkani" &&
      subLower.includes("konkani")
    ) {
      total += 20;
      communityMatched = true;
    } else if (prefs.communityPref === "maratha") {
      if (subLower === "maratha") {
        total += 20;
        communityMatched = true;
      } else if (subLower.includes("maratha")) {
        total += 16;
        communityMatched = true;
      } else {
        total += 8;
      }
    } else if (
      prefs.communityPref === "custom" &&
      prefs.communityQuery &&
      subLower.includes(prefs.communityQuery)
    ) {
      total += 20;
      communityMatched = true;
    } else {
      total += 7;
    }

    if (
      communityMatched &&
      prefs.communityPref &&
      prefs.communityPref !== "any"
    ) {
      matchedCount += 1;
      matchedReasons.push(`community (${profile.subCaste})`);
    }
    tags.push({
      label: profile.subCaste,
      tone:
        communityMatched && prefs.communityPref && prefs.communityPref !== "any"
          ? "green"
          : "neutral",
    });

    // 4. Annual Income (15 pts)
    const profileIncome = parseIncomeRange(profile.earning);
    let incomeMatched = false;

    if (!prefs.incomeRange || !profileIncome) {
      total += 15;
    } else {
      const [prefMin, prefMax] = prefs.incomeRange;
      const [profMin, profMax] = profileIncome;
      const fullyInRange = profMin >= prefMin && profMax <= prefMax;
      const overlaps = profMax >= prefMin && profMin <= prefMax;

      if (fullyInRange) {
        total += 15;
        incomeMatched = true;
        matchedCount += 1;
        matchedReasons.push(`income (${profile.earning})`);
      } else if (overlaps) {
        total += 11;
        incomeMatched = true;
        matchedReasons.push(`income (${profile.earning})`);
      } else {
        total += 5;
        mismatchNotes.push(`income is ${profile.earning}`);
      }
    }

    tags.push({
      label: profile.earning,
      tone: incomeMatched ? "gold" : "neutral",
    });

    // 5. Height (15 pts)
    let heightMatched = false;
    if (!prefs.heightRangeInches) {
      total += 15;
    } else {
      const [minH, maxH] = prefs.heightRangeInches;
      if (profile.heightInches >= minH && profile.heightInches <= maxH) {
        total += 15;
        heightMatched = true;
        matchedCount += 1;
        matchedReasons.push(`height (${profile.heightLabel})`);
      } else {
        const diff = Math.min(
          Math.abs(profile.heightInches - minH),
          Math.abs(profile.heightInches - maxH)
        );
        total += diff === 1 ? 10 : diff === 2 ? 7 : 4;
      }
    }

    tags.push({
      label: profile.heightLabel,
      tone: heightMatched ? "green" : "neutral",
    });

    // 6. Diet (10 pts)
    const dietLower = profile.diet.toLowerCase();
    let dietMatched = false;
    if (!prefs.dietPref || prefs.dietPref === "any" || prefs.dietPref === "nonveg_ok") {
      total += 10;
      dietMatched = true;
      if (prefs.dietPref === "nonveg_ok") {
        matchedCount += 1;
      }
    } else if (prefs.dietPref === "vegan") {
      if (dietLower === "vegan") {
        total += 10;
        dietMatched = true;
        matchedCount += 1;
        matchedReasons.push(`diet (${profile.diet})`);
      } else if (dietLower === "vegetarian") {
        total += 6;
      } else {
        total += 1;
      }
    } else if (prefs.dietPref === "veg") {
      if (dietLower === "vegetarian" || dietLower === "vegan") {
        total += 10;
        dietMatched = true;
        matchedCount += 1;
        matchedReasons.push(`diet (${profile.diet})`);
      } else {
        total += 2;
        mismatchNotes.push(`diet is ${profile.diet}`);
      }
    }

    tags.push({
      label: profile.diet,
      tone:
        dietMatched && prefs.dietPref && prefs.dietPref !== "any"
          ? "green"
          : "neutral",
    });

    const score = Math.max(45, Math.min(98, Math.round(total)));

    let explanation = "";
    if (matchedReasons.length > 0) {
      const top = matchedReasons.slice(0, 3).join(", ");
      explanation = `Matches your ${top}.`;
      if (mismatchNotes.length > 0) {
        explanation += ` Note: ${mismatchNotes[0]}.`;
      }
    } else {
      explanation = `${profile.education}, works in ${workCityShort}, ${profile.subCaste}, ${profile.earning}, ${profile.heightLabel}, ${profile.diet}.`;
    }

    return {
      profile,
      score,
      matchedCount,
      tags,
      explanation,
    };
  });

  return ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
    return a.profile.id.localeCompare(b.profile.id);
  });
}