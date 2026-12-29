import type { MatchProfile } from "../store/matchStore";
import { filterOppositeGenderMatches } from "./matching";

export type AiQuestionId =
  | "age"
  | "city"
  | "guna"
  | "education"
  | "values"
  | "diet";

export interface AiQuestionConfig {
  id: AiQuestionId;
  prompt: (pronoun: "she" | "he") => string;
  chips: readonly string[];
}

export interface AiMatchPreferences {
  ageRange: [number, number] | null;
  ageLabel: string;
  cityQuery: string;
  cityLabel: string;
  gunaRequirement: "strict" | "nice" | "none" | null;
  gunaMinScore: number;
  gunaLabel: string;
  educationMin: "postgrad" | "graduate" | "any" | null;
  educationLabel: string;
  valuesPriority: "family" | "career" | "balanced" | null;
  valuesLabel: string;
  dietPref: "veg" | "veg_egg" | "any" | null;
  dietLabel: string;
  minIncomeLpa: number | null;
}

export interface AiMatchTag {
  label: string;
  tone: "gold" | "green" | "neutral";
}

export interface AiMatchResult {
  profile: MatchProfile;
  score: number;
  gunaScore: number;
  tags: AiMatchTag[];
  explanation: string;
}

export const EMPTY_AI_PREFERENCES: AiMatchPreferences = {
  ageRange: null,
  ageLabel: "",
  cityQuery: "",
  cityLabel: "",
  gunaRequirement: null,
  gunaMinScore: 0,
  gunaLabel: "",
  educationMin: null,
  educationLabel: "",
  valuesPriority: null,
  valuesLabel: "",
  dietPref: null,
  dietLabel: "",
  minIncomeLpa: null,
};

export const AI_QUESTIONS: readonly AiQuestionConfig[] = [
  {
    id: "age",
    prompt: () => "What age range should your partner be in?",
    chips: [
      "22 to 26 years",
      "24 to 28 years",
      "26 to 30 years",
      "28 to 34 years",
    ],
  },
  {
    id: "city",
    prompt: (pronoun) =>
      `Which city should ${pronoun} be from or settle in?`,
    chips: [
      "Pune or nearby",
      "Mumbai or Thane",
      "Kolhapur / Satara / Sangli",
      "Open to anywhere",
    ],
  },
  {
    id: "guna",
    prompt: () => "How important is Guna Milan to your family?",
    chips: ["Must be 25 or more out of 36", "Nice to have", "Not important"],
  },
  {
    id: "education",
    prompt: () => "What minimum education level do you prefer?",
    chips: ["Graduate or above", "Post graduate preferred", "Any education"],
  },
  {
    id: "values",
    prompt: () => "What kind of family values and lifestyle fit you best?",
    chips: ["Family-oriented", "Career-focused", "Balanced mix"],
  },
  {
    id: "diet",
    prompt: () => "Do you have a preference for diet?",
    chips: ["Vegetarian only", "Veg or Eggetarian", "No strict preference"],
  },
];

// Approximate road distances from Pune (km) used for regional match tags
const DISTANCE_FROM_PUNE_KM: Record<string, number> = {
  pune: 0,
  satara: 112,
  "navi mumbai": 140,
  mumbai: 150,
  thane: 155,
  nashik: 210,
  kolhapur: 230,
  sangli: 235,
  "chhatrapati sambhajinagar": 235,
  "sambhaji nagar": 235,
  solapur: 250,
  nagpur: 710,
};

// Seeded sample Guna Milan estimates (replaced by real Kundali API once linked)
const SEEDED_GUNA_SCORES: Record<string, number> = {
  p1: 30,
  p2: 26,
  p3: 24,
  p4: 27,
  p5: 29,
  p6: 28,
  p7: 23,
  p8: 25,
  p9: 27,
  p10: 26,
  p11: 31,
  p12: 28,
  p13: 27,
  p14: 29,
  p15: 25,
  p16: 24,
  p17: 26,
  p18: 27,
  p19: 28,
  p20: 26,
};

export function getEstimatedGunaScore(profileId: string): number {
  if (SEEDED_GUNA_SCORES[profileId] !== undefined) {
    return SEEDED_GUNA_SCORES[profileId];
  }
  let hash = 0;
  for (let i = 0; i < profileId.length; i += 1) {
    hash = (hash * 31 + profileId.charCodeAt(i)) % 1000;
  }
  return 22 + (hash % 11);
}

function getEducationTier(education: string): "postgrad" | "graduate" | "other" {
  const lower = education.toLowerCase();
  if (
    /(mba|m\.?tech|m\.?sc|mca|md\b|ms\b|m\.?e\.?|pgdm|ca\b|ph\.?d|master)/.test(
      lower
    )
  ) {
    return "postgrad";
  }
  if (/(be\b|b\.?tech|bcs|bca|b\.?com|b\.?sc|b\.?arch|mbbs|bba|b\.?a\.)/.test(lower)) {
    return "graduate";
  }
  return "other";
}

function parseMinEarningLpa(earning: string): number {
  const match = earning.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

function normalizeCityToken(city: string): string {
  const lower = city.trim().toLowerCase();
  if (lower.includes("sambhaji")) return "chhatrapati sambhajinagar";
  return lower;
}

function extractShortCityLabel(city: string): string {
  if (city.toLowerCase().includes("sambhaji")) return "Sambhajinagar";
  return city;
}

function extractIncomeMention(text: string): number | null {
  const match = text.toLowerCase().match(/(\d+)\s*(?:lakh|lac|lpa)/);
  return match ? Number(match[1]) : null;
}

export function applyAnswerToPreferences(
  current: AiMatchPreferences,
  questionId: AiQuestionId,
  rawText: string
): AiMatchPreferences {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const next: AiMatchPreferences = { ...current };

  const mentionedIncome = extractIncomeMention(lower);
  if (mentionedIncome !== null) {
    next.minIncomeLpa = mentionedIncome;
  }

  if (questionId === "age") {
    const rangeMatch = lower.match(/(\d{2})\s*(?:to|-|–|and)\s*(\d{2})/);
    const singleMatch = lower.match(/(\d{2})/);
    if (rangeMatch) {
      const min = Math.max(18, Math.min(Number(rangeMatch[1]), Number(rangeMatch[2])));
      const max = Math.max(min, Math.max(Number(rangeMatch[1]), Number(rangeMatch[2])));
      next.ageRange = [min, max];
      next.ageLabel = `${min} to ${max} years`;
    } else if (singleMatch) {
      const center = Math.max(20, Number(singleMatch[1]));
      next.ageRange = [Math.max(18, center - 2), center + 2];
      next.ageLabel = `Around ${center} years`;
    } else {
      next.ageRange = null;
      next.ageLabel = text;
    }
    return next;
  }

  if (questionId === "city") {
    if (
      lower.includes("any") ||
      lower.includes("open") ||
      lower.includes("doesn't matter")
    ) {
      next.cityQuery = "";
      next.cityLabel = "Any city";
    } else if (lower.includes("pune")) {
      next.cityQuery = "pune";
      next.cityLabel = "Pune and nearby";
    } else if (lower.includes("mumbai") || lower.includes("thane")) {
      next.cityQuery = "mumbai";
      next.cityLabel = "Mumbai / Thane";
    } else if (
      lower.includes("kolhapur") ||
      lower.includes("satara") ||
      lower.includes("sangli")
    ) {
      next.cityQuery = "western";
      next.cityLabel = "Kolhapur / Satara / Sangli";
    } else {
      next.cityQuery = lower;
      next.cityLabel = text;
    }
    return next;
  }

  if (questionId === "guna") {
    if (
      lower.includes("not important") ||
      lower.includes("no ") ||
      lower === "no" ||
      lower.includes("don't") ||
      lower.includes("skip")
    ) {
      next.gunaRequirement = "none";
      next.gunaMinScore = 0;
      next.gunaLabel = "Guna flexible";
    } else if (lower.includes("nice")) {
      next.gunaRequirement = "nice";
      next.gunaMinScore = 20;
      next.gunaLabel = "Guna preferred";
    } else {
      const numMatch = lower.match(/(\d{2})/);
      const minGuna = numMatch
        ? Math.max(18, Math.min(36, Number(numMatch[1])))
        : 25;
      next.gunaRequirement = "strict";
      next.gunaMinScore = minGuna;
      next.gunaLabel = `Guna ${minGuna}+`;
    }
    return next;
  }

  if (questionId === "education") {
    if (lower.includes("post") || lower.includes("mba") || lower.includes("master") || lower.includes("m.tech")) {
      next.educationMin = "postgrad";
      next.educationLabel = "Post graduate";
    } else if (lower.includes("any") || lower.includes("no preference")) {
      next.educationMin = "any";
      next.educationLabel = "Any education";
    } else {
      next.educationMin = "graduate";
      next.educationLabel = "Graduate or above";
    }
    return next;
  }

  if (questionId === "values") {
    if (lower.includes("career") || lower.includes("ambitious")) {
      next.valuesPriority = "career";
      next.valuesLabel = "Career-focused";
    } else if (lower.includes("balance") || lower.includes("both") || lower.includes("mix")) {
      next.valuesPriority = "balanced";
      next.valuesLabel = "Balanced mix";
    } else {
      next.valuesPriority = "family";
      next.valuesLabel = "Family-oriented";
    }
    return next;
  }

  if (questionId === "diet") {
    if (lower.includes("egg")) {
      next.dietPref = "veg_egg";
      next.dietLabel = "Veg or Eggetarian";
    } else if (
      lower.includes("no strict") ||
      lower.includes("any") ||
      lower.includes("non")
    ) {
      next.dietPref = "any";
      next.dietLabel = "Any diet";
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
  if (prefs.ageLabel) chips.push(prefs.ageLabel);
  if (prefs.cityLabel) chips.push(prefs.cityLabel);
  if (prefs.gunaLabel) chips.push(prefs.gunaLabel);
  if (prefs.educationLabel) chips.push(prefs.educationLabel);
  if (prefs.valuesLabel) chips.push(prefs.valuesLabel);
  if (prefs.dietLabel) chips.push(prefs.dietLabel);
  return chips;
}

function scoreCityFit(
  profile: MatchProfile,
  cityQuery: string
): { points: number; tag: AiMatchTag | null; note: string } {
  const home = normalizeCityToken(profile.city);
  const work = normalizeCityToken(profile.workCity);

  if (!cityQuery) {
    return {
      points: 22,
      tag: { label: extractShortCityLabel(profile.city), tone: "neutral" },
      note: `Based in ${extractShortCityLabel(profile.city)}.`,
    };
  }

  if (cityQuery === "western") {
    const westernCities = ["kolhapur", "satara", "sangli"];
    if (westernCities.includes(home) || westernCities.includes(work)) {
      return {
        points: 25,
        tag: { label: extractShortCityLabel(profile.city), tone: "green" },
        note: `Connected to ${extractShortCityLabel(profile.city)}, matching your region choice.`,
      };
    }
    return {
      points: 11,
      tag: { label: extractShortCityLabel(profile.city), tone: "neutral" },
      note: `Based in ${extractShortCityLabel(profile.city)}, outside Kolhapur/Satara/Sangli.`,
    };
  }

  if (home.includes(cityQuery)) {
    return {
      points: 25,
      tag: { label: "Same city", tone: "green" },
      note: `Lives in ${extractShortCityLabel(profile.city)}.`,
    };
  }

  if (work.includes(cityQuery)) {
    return {
      points: 21,
      tag: { label: `Works in ${extractShortCityLabel(profile.workCity)}`, tone: "green" },
      note: `From ${extractShortCityLabel(profile.city)}, currently works in ${extractShortCityLabel(profile.workCity)}.`,
    };
  }

  if (cityQuery === "pune") {
    const dist = DISTANCE_FROM_PUNE_KM[home];
    if (typeof dist === "number") {
      if (dist <= 160) {
        return {
          points: 17,
          tag: { label: `Works in ${extractShortCityLabel(profile.workCity)}`, tone: "green" },
          note: `From ${extractShortCityLabel(profile.city)} (~${dist} km from Pune), working in ${extractShortCityLabel(profile.workCity)}.`,
        };
      }
      if (dist <= 260) {
        return {
          points: 12,
          tag: {
            label: `${extractShortCityLabel(profile.city)}, ~${dist} km`,
            tone: "neutral",
          },
          note: `Outside Pune (${extractShortCityLabel(profile.city)}, ~${dist} km away), so location scores slightly lower.`,
        };
      }
    }
  }

  return {
    points: 8,
    tag: { label: extractShortCityLabel(profile.city), tone: "neutral" },
    note: `Based in ${extractShortCityLabel(profile.city)}, outside your preferred city.`,
  };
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
    const gunaScore = getEstimatedGunaScore(profile.id);
    const tags: AiMatchTag[] = [
      { label: `Guna Milan ${gunaScore} of 36`, tone: "gold" },
    ];

    let total = 0;
    const reasons: string[] = [];

    // 1. Age fit (25 pts)
    let ageInRange = true;
    if (prefs.ageRange) {
      const [minAge, maxAge] = prefs.ageRange;
      if (profile.age >= minAge && profile.age <= maxAge) {
        total += 25;
        reasons.push("is in your age range");
      } else {
        ageInRange = false;
        const diff = Math.min(
          Math.abs(profile.age - minAge),
          Math.abs(profile.age - maxAge)
        );
        total += diff === 1 ? 18 : diff === 2 ? 12 : 5;
      }
    } else {
      total += 22;
    }

    // 2. City / location fit (25 pts)
    const cityFit = scoreCityFit(profile, prefs.cityQuery);
    total += cityFit.points;
    if (cityFit.tag) tags.push(cityFit.tag);

    // 3. Guna Milan fit (20 pts)
    if (prefs.gunaRequirement === "strict") {
      if (gunaScore >= prefs.gunaMinScore) {
        total += 20;
      } else {
        total += Math.max(4, 16 - (prefs.gunaMinScore - gunaScore) * 3);
      }
    } else if (prefs.gunaRequirement === "nice") {
      total += Math.min(19, Math.round(10 + (gunaScore - 20) * 0.8));
    } else {
      total += 18;
    }

    // 4. Education fit (12 pts)
    const tier = getEducationTier(profile.education);
    if (tier === "postgrad") {
      tags.push({ label: "Post graduate", tone: "green" });
    } else if (tier === "graduate") {
      tags.push({ label: "Graduate", tone: "green" });
    }

    if (prefs.educationMin === "postgrad") {
      total += tier === "postgrad" ? 12 : tier === "graduate" ? 8 : 5;
    } else if (prefs.educationMin === "graduate") {
      total += tier === "postgrad" || tier === "graduate" ? 12 : 6;
    } else {
      total += 10;
    }

    // 5. Values / lifestyle fit (10 pts)
    const aboutLower = (profile.about ?? "").toLowerCase();
    const isFamilyProfile =
      profile.managedByLabel === "Family" || aboutLower.includes("family");
    const isCareerProfile =
      aboutLower.includes("career") || aboutLower.includes("focused");

    if (prefs.valuesPriority === "family") {
      total += isFamilyProfile ? 10 : 6;
    } else if (prefs.valuesPriority === "career") {
      total += isCareerProfile ? 10 : 7;
    } else {
      total += 9;
    }

    // 6. Diet fit (8 pts)
    const dietLower = profile.diet.toLowerCase();
    if (prefs.dietPref === "veg") {
      total +=
        dietLower === "vegetarian" || dietLower === "vegan" ? 8 : 2;
    } else if (prefs.dietPref === "veg_egg") {
      total +=
        dietLower === "vegetarian" ||
        dietLower === "vegan" ||
        dietLower === "eggetarian"
          ? 8
          : 4;
    } else {
      total += 8;
    }

    // Optional income check when typed into chat
    if (prefs.minIncomeLpa !== null) {
      const profileLpa = parseMinEarningLpa(profile.earning);
      if (profileLpa < prefs.minIncomeLpa) {
        total -= 4;
      }
    }

    // Verified badge boost & tag
    if (profile.verified) {
      total += 2;
      tags.push({ label: "Aadhar verified", tone: "green" });
    }

    const score = Math.max(58, Math.min(96, Math.round(total)));

    // Build grounded explanation strictly from known profile fields
    const sentenceParts: string[] = [];
    if (ageInRange && gunaScore >= 25) {
      sentenceParts.push(
        `Matches your age range with a strong estimated Guna score (${gunaScore}/36).`
      );
    } else if (reasons.length > 0) {
      sentenceParts.push(`Fits your age range and education preferences.`);
    } else if (gunaScore >= 25) {
      sentenceParts.push(
        `Strong estimated Guna score (${gunaScore}/36) and solid education fit.`
      );
    } else {
      sentenceParts.push(
        `${profile.education} profile with ${profile.diet.toLowerCase()} diet preference.`
      );
    }

    sentenceParts.push(cityFit.note);

    if (prefs.valuesPriority === "family" && isFamilyProfile) {
      sentenceParts.push(
        profile.managedByLabel === "Family"
          ? "Profile is family-managed."
          : "Bio highlights strong family values."
      );
    }

    return {
      profile,
      score,
      gunaScore,
      tags,
      explanation: sentenceParts.join(" "),
    };
  });

  return ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.gunaScore - a.gunaScore;
  });
}