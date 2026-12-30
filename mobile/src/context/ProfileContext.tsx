import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { profileService } from "../services/profile.service";
import { useAuthStore } from "../store/authStore";
import {
  type MembershipPlanId,
  type PartnerPreferences,
  useMatchStore,
} from "../store/matchStore";
import { useOnboardingStore } from "../store/onboardingStore";

export interface MasterOption {
  id: string;
  label: string;
  value: string;
}

export interface PendingPolicy {
  id: string;
  title: string;
  slug: string;
  version: string;
}

export interface ProfileAddress {
  country: string;
  state: string;
  city: string;
  landmark: string;
  houseNo: string;
  postalCode: string;
}

interface ProfileContextValue {
  profile: Record<string, unknown> | null;
  media: Array<Record<string, unknown>>;
  pendingPolicies: PendingPolicy[];
  masterData: Record<string, MasterOption[]>;
  gender: string;
  address: ProfileAddress;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
  refreshMasterData: () => Promise<void>;
  updateProfile: (payload: Record<string, unknown>) => Promise<void>;
  updateGender: (gender: string) => void;
  updateAddress: (patch: Partial<ProfileAddress>) => void;
  acceptPolicy: (contentPageId: string, version: string) => Promise<void>;
}

function readRange(
  raw: unknown,
  fallback: [number, number]
): [number, number] {
  if (
    Array.isArray(raw) &&
    raw.length === 2 &&
    typeof raw[0] === "number" &&
    typeof raw[1] === "number" &&
    Number.isFinite(raw[0]) &&
    Number.isFinite(raw[1])
  ) {
    return [raw[0], raw[1]];
  }
  return fallback;
}

function hydrateMatchPreferences(rawPrefs: unknown) {
  if (!rawPrefs || typeof rawPrefs !== "object") return;
  const obj = rawPrefs as Record<string, unknown>;
  if (Object.keys(obj).length === 0) return;

  const fallback = useMatchStore.getState().preferences;
  const nextPrefs: PartnerPreferences = {
    ageRange: readRange(obj.ageRange, fallback.ageRange),
    heightRange: readRange(obj.heightRange, fallback.heightRange),
    diet: typeof obj.diet === "string" ? obj.diet : fallback.diet,
    maritalStatus:
      typeof obj.maritalStatus === "string"
        ? obj.maritalStatus
        : fallback.maritalStatus,
    subCaste:
      typeof obj.subCaste === "string" ? obj.subCaste : fallback.subCaste,
    manglik: typeof obj.manglik === "string" ? obj.manglik : fallback.manglik,
    preferredCity:
      typeof obj.preferredCity === "string"
        ? obj.preferredCity
        : fallback.preferredCity,
    preferredCountry:
      typeof obj.preferredCountry === "string"
        ? obj.preferredCountry
        : fallback.preferredCountry,
    education:
      typeof obj.education === "string" ? obj.education : fallback.education,
    earning: typeof obj.earning === "string" ? obj.earning : fallback.earning,
  };

  useMatchStore.setState({
    preferences: nextPrefs,
    preferencesSet: true,
  });
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const updateUser = useAuthStore((s) => s.updateUser);

  const storeAddress = useOnboardingStore((s) => s.address);
  const gender = useOnboardingStore((s) => s.basicInfo.gender);

  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [media, setMedia] = useState<Array<Record<string, unknown>>>([]);
  const [pendingPolicies, setPendingPolicies] = useState<PendingPolicy[]>([]);
  const [masterData, setMasterData] = useState<Record<string, MasterOption[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const address = useMemo<ProfileAddress>(
    () => ({
      country: storeAddress.country,
      state: storeAddress.state,
      city: storeAddress.city,
      landmark: storeAddress.landmark,
      houseNo: storeAddress.houseFlatNo,
      postalCode: storeAddress.pincode,
    }),
    [
      storeAddress.country,
      storeAddress.state,
      storeAddress.city,
      storeAddress.landmark,
      storeAddress.houseFlatNo,
      storeAddress.pincode,
    ]
  );

  const updateGender = useCallback((nextGender: string) => {
    useOnboardingStore.getState().updateBasicInfo({ gender: nextGender });
  }, []);

  const updateAddress = useCallback((patch: Partial<ProfileAddress>) => {
    const mapped: Record<string, string> = {};
    if (patch.country !== undefined) mapped.country = patch.country;
    if (patch.state !== undefined) mapped.state = patch.state;
    if (patch.city !== undefined) mapped.city = patch.city;
    if (patch.landmark !== undefined) mapped.landmark = patch.landmark;
    if (patch.houseNo !== undefined) mapped.houseFlatNo = patch.houseNo;
    if (patch.postalCode !== undefined) mapped.pincode = patch.postalCode;
    useOnboardingStore.getState().updateAddress(mapped);
  }, []);

  const refreshMasterData = useCallback(async () => {
    try {
      const res = await profileService.getMasterData();
      setMasterData(res.data);
    } catch {
      // Keep local fallback options if offline during dev startup
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!useAuthStore.getState().token) {
      setProfile(null);
      setMedia([]);
      setPendingPolicies([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await profileService.getMe();
      setProfile(res.profile);
      setMedia(res.media);
      setPendingPolicies(res.pendingPolicies);

      useOnboardingStore.getState().hydrateFromProfile(res.profile);
      hydrateMatchPreferences(res.profile.preferences);

      const normalizedPlan: "Free" | "Silver" | "Gold" =
        res.profile.plan === "Gold" || res.profile.plan === "Silver"
          ? res.profile.plan
          : "Free";
      const planId: MembershipPlanId =
        normalizedPlan === "Gold"
          ? "gold"
          : normalizedPlan === "Silver"
            ? "silver"
            : "free";

      useMatchStore.setState({
        activePlan: planId,
        isPaidMember: planId !== "free",
      });

      updateUser({
        name: String(res.profile.name ?? ""),
        plan: normalizedPlan,
        verificationStatus:
          (res.profile.verification_status as
            | "Not Submitted"
            | "Pending"
            | "Verified") ?? "Not Submitted",
        onboardingCompleted: Boolean(res.profile.onboardingCompleted),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, [updateUser]);

  const updateProfile = useCallback(
    async (payload: Record<string, unknown>) => {
      await profileService.updateProfile(payload);
      await refreshProfile();
    },
    [refreshProfile]
  );

  const acceptPolicy = useCallback(
    async (contentPageId: string, version: string) => {
      await profileService.acceptPolicy(contentPageId, version);
      setPendingPolicies((prev) =>
        prev.filter((p) => !(p.id === contentPageId && p.version === version))
      );
    },
    []
  );

  useEffect(() => {
    void refreshMasterData();
  }, [refreshMasterData]);

  useEffect(() => {
    if (token) {
      void refreshProfile();
    } else {
      setProfile(null);
      setMedia([]);
      setPendingPolicies([]);
    }
  }, [token, refreshProfile]);

  return (
    <ProfileContext.Provider
      value={{
        profile,
        media,
        pendingPolicies,
        masterData,
        gender,
        address,
        loading,
        error,
        refreshProfile,
        refreshMasterData,
        updateProfile,
        updateGender,
        updateAddress,
        acceptPolicy,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error("useProfile must be used inside <ProfileProvider>");
  }
  return ctx;
}