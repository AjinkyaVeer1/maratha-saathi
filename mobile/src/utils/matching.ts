export type Gender = "Male" | "Female";

export function normalizeGender(value?: string | null): Gender | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (
    normalized === "male" ||
    normalized === "m" ||
    normalized === "groom" ||
    normalized === "boy"
  ) {
    return "Male";
  }
  if (
    normalized === "female" ||
    normalized === "f" ||
    normalized === "bride" ||
    normalized === "girl"
  ) {
    return "Female";
  }
  return null;
}

export function getOppositeGender(value?: string | null): Gender | null {
  const gender = normalizeGender(value);
  if (gender === "Male") return "Female";
  if (gender === "Female") return "Male";
  return null;
}

export function filterOppositeGenderMatches<
  T extends { gender?: string | null },
>(profiles: readonly T[], currentUserGender?: string | null): T[] {
  const targetGender = getOppositeGender(currentUserGender);
  if (!targetGender) return [];
  return profiles.filter(
    (profile) => normalizeGender(profile.gender) === targetGender
  );
}