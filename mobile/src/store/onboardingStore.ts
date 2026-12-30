import { create } from "zustand";
import { profileService } from "../services/profile.service";
import { useAuthStore } from "./authStore";

export type ManagedBy = "self" | "family";
export type ProfileRelation = "son" | "daughter" | "sibling" | "relative";
export type VerificationStatus = "verified" | "pending";
export type PhotoVisibility = "all" | "premium";

export interface ProfileCopy {
  basicDetailsTitle: string;
  aboutPlaceholder: string;
  fatherAliveLabel: string;
  motherAliveLabel: string;
  educationTitle: string;
  photosTitle: string;
  idVerificationTitle: string;
}

const RELATION_LABEL: Record<ProfileRelation, string> = {
  son: "Son",
  daughter: "Daughter",
  sibling: "Sibling",
  relative: "Relative",
};

export function getProfileCopy(
  managedBy: ManagedBy | null,
  relation: ProfileRelation | null
): ProfileCopy {
  if (managedBy === "family" && relation) {
    const noun = RELATION_LABEL[relation];
    return {
      basicDetailsTitle: `Tell us about your ${noun}`,
      aboutPlaceholder: `Write a brief introduction about your ${noun}`,
      fatherAliveLabel: "Is Father Alive",
      motherAliveLabel: "Is Mother Alive",
      educationTitle: `${noun}'s Education,\nProfession`,
      photosTitle: `${noun}'s Photos &\nVerification`,
      idVerificationTitle: `${noun}'s ID Verification`,
    };
  }

  return {
    basicDetailsTitle: "Tell us about yourself",
    aboutPlaceholder: "Write a brief introduction about yourself",
    fatherAliveLabel: "Is Your Father Alive",
    motherAliveLabel: "Is Your Mother Alive",
    educationTitle: "Education, Profession",
    photosTitle: "Photos & Verification",
    idVerificationTitle: "ID Verification",
  };
}

export interface BasicInfoData {
  fullName: string;
  email: string;
  dob: string;
  timeOfBirth: string;
  placeOfBirth: string;
  subCaste: string;
  gender: string;
  maritalStatus: string;
  height: string;
  weight: string;
  bloodGroup: string;
  complexion: string;
  physicalDisability: string;
  disabilityDetails: string;
  diet: string;
  spectacles: string;
  about: string;
}

export interface AddressData {
  country: string;
  state: string;
  city: string;
  landmark: string;
  houseFlatNo: string;
  pincode: string;
}

export interface FamilyData {
  fatherName: string;
  motherName: string;
  parentMobile: string;
  fatherAlive: string;
  motherAlive: string;
  brothers: string;
  marriedBrothers: string;
  sisters: string;
  marriedSisters: string;
  nativeRegion: string;
  nativeVillage: string;
  familyWealth: string;
  familyRelatives: string;
}

export interface EducationData {
  highestEducation: string;
  college: string;
  occupation: string;
  designation: string;
  company: string;
  workingCity: string;
  annualIncome: string;
}

export interface UploadedFile {
  uri: string;
  name: string;
  sizeLabel: string;
}

interface OnboardingState {
  managedBy: ManagedBy | null;
  relation: ProfileRelation | null;
  mobileNumber: string;
  memberId: string;
  verificationStatus: VerificationStatus;
  basicInfo: BasicInfoData;
  address: AddressData;
  family: FamilyData;
  education: EducationData;
  photos: (string | null)[];
  photoVisibility: PhotoVisibility;
  idType: string;
  idNumber: string;
  idDocument: UploadedFile | null;
  saving: boolean;
  syncError: string | null;

  setManagedBy: (role: ManagedBy) => void;
  setRelation: (relation: ProfileRelation | null) => void;
  setMobileNumber: (phone: string) => void;
  setMemberId: (memberId: string) => void;
  setVerificationStatus: (status: VerificationStatus) => void;
  updateBasicInfo: (patch: Partial<BasicInfoData>) => void;
  updateAddress: (patch: Partial<AddressData>) => void;
  updateFamily: (patch: Partial<FamilyData>) => void;
  updateEducation: (patch: Partial<EducationData>) => void;
  setPhotoAt: (index: number, uri: string | null) => void;
  setPhotos: (photos: (string | null)[]) => void;
  setPhotoVisibility: (visibility: PhotoVisibility) => void;
  setIdType: (idType: string) => void;
  setIdNumber: (idNumber: string) => void;
  setIdDocument: (doc: UploadedFile | null) => void;
  hydrateFromProfile: (profile: Record<string, unknown>) => void;
  syncToBackend: (options?: { complete?: boolean }) => Promise<void>;
  resetOnboarding: () => void;
}

const initialBasicInfo: BasicInfoData = {
  fullName: "",
  email: "",
  dob: "",
  timeOfBirth: "",
  placeOfBirth: "",
  subCaste: "",
  gender: "",
  maritalStatus: "",
  height: "",
  weight: "",
  bloodGroup: "",
  complexion: "",
  physicalDisability: "",
  disabilityDetails: "",
  diet: "",
  spectacles: "",
  about: "",
};

const initialAddress: AddressData = {
  country: "",
  state: "",
  city: "",
  landmark: "",
  houseFlatNo: "",
  pincode: "",
};

const initialFamily: FamilyData = {
  fatherName: "",
  motherName: "",
  parentMobile: "",
  fatherAlive: "",
  motherAlive: "",
  brothers: "",
  marriedBrothers: "",
  sisters: "",
  marriedSisters: "",
  nativeRegion: "",
  nativeVillage: "",
  familyWealth: "",
  familyRelatives: "",
};

const initialEducation: EducationData = {
  highestEducation: "",
  college: "",
  occupation: "",
  designation: "",
  company: "",
  workingCity: "",
  annualIncome: "",
};

const isFilled = (value: string) => value.trim().length > 0;
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

function parseAgeFromDob(dob: string): number | undefined {
  const trimmed = dob.trim();
  if (!trimmed) return undefined;

  let year: number;
  let month: number;
  let day: number;

  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);

  if (iso) {
    year = Number.parseInt(iso[1], 10);
    month = Number.parseInt(iso[2], 10);
    day = Number.parseInt(iso[3], 10);
  } else if (dmy) {
    day = Number.parseInt(dmy[1], 10);
    month = Number.parseInt(dmy[2], 10);
    year = Number.parseInt(dmy[3], 10);
  } else {
    return undefined;
  }

  const today = new Date();
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }

  return age >= 18 && age <= 90 ? age : undefined;
}

function parseHeightToCm(height: string): number | undefined {
  const trimmed = height.trim().toLowerCase();
  if (!trimmed) return undefined;

  const ftIn = trimmed.match(/(\d+)\s*(?:ft|')\s*(\d+)?\s*(?:in|")?/);
  if (ftIn) {
    const feet = Number.parseInt(ftIn[1], 10);
    const inches = ftIn[2] ? Number.parseInt(ftIn[2], 10) : 0;
    const cm = Math.round(feet * 30.48 + inches * 2.54);
    return cm >= 120 && cm <= 230 ? cm : undefined;
  }

  const cmMatch = trimmed.match(/^(\d{3})(?:\s*cm)?$/);
  if (cmMatch) {
    const cm = Number.parseInt(cmMatch[1], 10);
    return cm >= 120 && cm <= 230 ? cm : undefined;
  }

  return undefined;
}

function compactObject(obj: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    const trimmed = v.trim();
    if (trimmed) out[k] = trimmed;
  }
  return out;
}

function pickString(
  raw: unknown,
  fallback: string
): string {
  return typeof raw === "string" && raw.trim().length > 0 ? raw : fallback;
}

function buildProfilePayload(
  state: OnboardingState,
  complete?: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const { managedBy, relation, basicInfo, address, family, education } = state;

  if (managedBy) payload.profileFor = managedBy;
  if (relation) payload.familyRelation = relation;

  if (isFilled(basicInfo.fullName)) payload.name = basicInfo.fullName.trim();
  if (isEmail(basicInfo.email)) payload.email = basicInfo.email.trim().toLowerCase();
  if (basicInfo.gender === "Male" || basicInfo.gender === "Female") {
    payload.gender = basicInfo.gender;
  }
  if (isFilled(basicInfo.dob)) {
    payload.dob = basicInfo.dob.trim();
    const age = parseAgeFromDob(basicInfo.dob);
    if (age !== undefined) payload.age = age;
  }
  if (isFilled(basicInfo.subCaste)) payload.subCaste = basicInfo.subCaste.trim();
  if (isFilled(basicInfo.maritalStatus)) {
    payload.maritalStatus = basicInfo.maritalStatus.trim();
  }
  const heightCm = parseHeightToCm(basicInfo.height);
  if (heightCm !== undefined) payload.heightCm = heightCm;
  if (isFilled(basicInfo.diet)) payload.diet = basicInfo.diet.trim();
  if (isFilled(basicInfo.about)) payload.about = basicInfo.about.trim();

  if (isFilled(address.city)) payload.city = address.city.trim();
  const addressObj = compactObject({ ...address });
  if (Object.keys(addressObj).length > 0) payload.address = addressObj;

  const familyObj = compactObject({ ...family });
  if (Object.keys(familyObj).length > 0) payload.family = familyObj;

  if (isFilled(education.highestEducation)) {
    payload.education = education.highestEducation.trim();
  }
  if (isFilled(education.occupation)) {
    payload.profession = education.occupation.trim();
  }
  if (isFilled(education.annualIncome)) {
    payload.incomeRange = education.annualIncome.trim();
  }

  if (complete !== undefined) payload.onboardingCompleted = complete;

  return payload;
}

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  managedBy: null,
  relation: null,
  mobileNumber: "",
  memberId: "",
  verificationStatus: "pending",
  basicInfo: initialBasicInfo,
  address: initialAddress,
  family: initialFamily,
  education: initialEducation,
  photos: [null, null, null],
  photoVisibility: "premium",
  idType: "PAN Card",
  idNumber: "",
  idDocument: null,
  saving: false,
  syncError: null,

  setManagedBy: (role) =>
    set((state) => ({
      managedBy: role,
      relation: role === "self" ? null : state.relation,
    })),

  setRelation: (relation) =>
    set((state) => {
      const autoGender =
        relation === "son"
          ? "Male"
          : relation === "daughter"
            ? "Female"
            : state.basicInfo.gender;
      return {
        relation,
        basicInfo: { ...state.basicInfo, gender: autoGender },
      };
    }),

  setMobileNumber: (phone) => set({ mobileNumber: phone }),

  setMemberId: (memberId) => set({ memberId }),

  setVerificationStatus: (verificationStatus) => set({ verificationStatus }),

  updateBasicInfo: (patch) =>
    set((state) => ({ basicInfo: { ...state.basicInfo, ...patch } })),

  updateAddress: (patch) =>
    set((state) => ({ address: { ...state.address, ...patch } })),

  updateFamily: (patch) =>
    set((state) => ({ family: { ...state.family, ...patch } })),

  updateEducation: (patch) =>
    set((state) => ({ education: { ...state.education, ...patch } })),

  setPhotoAt: (index, uri) =>
    set((state) => {
      const next = [...state.photos];
      next[index] = uri;
      return { photos: next };
    }),

  setPhotos: (photos) => set({ photos }),

  setPhotoVisibility: (photoVisibility) => set({ photoVisibility }),

  setIdType: (idType) => set({ idType }),
  setIdNumber: (idNumber) => set({ idNumber }),
  setIdDocument: (idDocument) => set({ idDocument }),

  hydrateFromProfile: (profile) =>
    set((state) => {
      const addr =
        profile.address && typeof profile.address === "object"
          ? (profile.address as Record<string, unknown>)
          : {};
      const fam =
        profile.family && typeof profile.family === "object"
          ? (profile.family as Record<string, unknown>)
          : {};
      const priv =
        profile.privacyPrefs && typeof profile.privacyPrefs === "object"
          ? (profile.privacyPrefs as Record<string, unknown>)
          : {};

      const profileFor = profile.profile_for;
      const familyRel = profile.family_relation;
      const validManagedBy: ManagedBy | null =
        profileFor === "self" || profileFor === "family"
          ? profileFor
          : state.managedBy;
      const validRelation: ProfileRelation | null =
        familyRel === "son" ||
        familyRel === "daughter" ||
        familyRel === "sibling" ||
        familyRel === "relative"
          ? familyRel
          : state.relation;

      return {
        memberId: pickString(profile.id, state.memberId),
        mobileNumber: pickString(profile.mobile, state.mobileNumber),
        managedBy: validManagedBy,
        relation: validRelation,
        verificationStatus:
          profile.verification_status === "Verified" ? "verified" : "pending",
        photoVisibility:
          priv.photoVisibility === "all" || priv.photoVisibility === "premium"
            ? priv.photoVisibility
            : state.photoVisibility,
        basicInfo: {
          ...state.basicInfo,
          fullName: pickString(profile.name, state.basicInfo.fullName),
          email: pickString(profile.email, state.basicInfo.email),
          dob: pickString(profile.dob, state.basicInfo.dob),
          subCaste: pickString(profile.sub_caste, state.basicInfo.subCaste),
          gender: pickString(profile.gender, state.basicInfo.gender),
          maritalStatus: pickString(
            profile.marital_status,
            state.basicInfo.maritalStatus
          ),
          height:
            typeof profile.height_cm === "number" && profile.height_cm > 0
              ? `${profile.height_cm} cm`
              : state.basicInfo.height,
          diet: pickString(profile.diet, state.basicInfo.diet),
          about: pickString(profile.about, state.basicInfo.about),
        },
        address: {
          country: pickString(addr.country, state.address.country),
          state: pickString(addr.state, state.address.state),
          city: pickString(addr.city ?? profile.city, state.address.city),
          landmark: pickString(addr.landmark, state.address.landmark),
          houseFlatNo: pickString(addr.houseFlatNo, state.address.houseFlatNo),
          pincode: pickString(addr.pincode, state.address.pincode),
        },
        family: {
          fatherName: pickString(fam.fatherName, state.family.fatherName),
          motherName: pickString(fam.motherName, state.family.motherName),
          parentMobile: pickString(fam.parentMobile, state.family.parentMobile),
          fatherAlive: pickString(fam.fatherAlive, state.family.fatherAlive),
          motherAlive: pickString(fam.motherAlive, state.family.motherAlive),
          brothers: pickString(fam.brothers, state.family.brothers),
          marriedBrothers: pickString(
            fam.marriedBrothers,
            state.family.marriedBrothers
          ),
          sisters: pickString(fam.sisters, state.family.sisters),
          marriedSisters: pickString(
            fam.marriedSisters,
            state.family.marriedSisters
          ),
          nativeRegion: pickString(fam.nativeRegion, state.family.nativeRegion),
          nativeVillage: pickString(
            fam.nativeVillage,
            state.family.nativeVillage
          ),
          familyWealth: pickString(fam.familyWealth, state.family.familyWealth),
          familyRelatives: pickString(
            fam.familyRelatives,
            state.family.familyRelatives
          ),
        },
        education: {
          ...state.education,
          highestEducation: pickString(
            profile.education,
            state.education.highestEducation
          ),
          occupation: pickString(profile.profession, state.education.occupation),
          annualIncome: pickString(
            profile.income_range,
            state.education.annualIncome
          ),
        },
      };
    }),

  syncToBackend: async (options) => {
    if (!useAuthStore.getState().token) return;

    const payload = buildProfilePayload(get(), options?.complete);
    if (Object.keys(payload).length === 0) return;

    set({ saving: true, syncError: null });
    try {
      await profileService.updateProfile(payload);
      if (options?.complete) {
        const currentUser = useAuthStore.getState().user;
        useAuthStore.getState().updateUser({
          name:
            (payload.name as string | undefined) ?? currentUser?.name ?? "",
          onboardingCompleted: true,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save profile";
      set({ syncError: msg });
      throw err;
    } finally {
      set({ saving: false });
    }
  },

  resetOnboarding: () =>
    set({
      managedBy: null,
      relation: null,
      mobileNumber: "",
      memberId: "",
      verificationStatus: "pending",
      basicInfo: initialBasicInfo,
      address: initialAddress,
      family: initialFamily,
      education: initialEducation,
      photos: [null, null, null],
      photoVisibility: "premium",
      idType: "PAN Card",
      idNumber: "",
      idDocument: null,
      saving: false,
      syncError: null,
    }),
}));

export interface IncompleteStep {
  key:
    | "basic-info"
    | "address"
    | "family-background"
    | "education-career"
    | "photos";
  label: string;
  route:
    | "/(onboarding)/basic-info"
    | "/(onboarding)/address"
    | "/(onboarding)/family-background"
    | "/(onboarding)/education-career"
    | "/(onboarding)/photos";
}

type CompletionSnapshot = Pick<
  OnboardingState,
  | "basicInfo"
  | "address"
  | "family"
  | "education"
  | "photos"
  | "idType"
  | "idNumber"
  | "idDocument"
>;

export function getProfileCompletionPercentage(
  state: CompletionSnapshot
): number {
  const {
    basicInfo,
    address,
    family,
    education,
    photos,
    idType,
    idNumber,
    idDocument,
  } = state;

  const checks: boolean[] = [
    isFilled(basicInfo.fullName),
    isFilled(basicInfo.email),
    isFilled(basicInfo.dob),
    isFilled(basicInfo.timeOfBirth),
    isFilled(basicInfo.placeOfBirth),
    isFilled(basicInfo.subCaste),
    isFilled(basicInfo.gender),
    isFilled(basicInfo.maritalStatus),
    isFilled(basicInfo.height),
    isFilled(basicInfo.weight),
    isFilled(basicInfo.bloodGroup),
    isFilled(basicInfo.complexion),
    isFilled(basicInfo.physicalDisability),
    basicInfo.physicalDisability !== "Yes" ||
      isFilled(basicInfo.disabilityDetails),
    isFilled(basicInfo.diet),
    isFilled(basicInfo.spectacles),
    isFilled(address.country),
    isFilled(address.state),
    isFilled(address.city),
    isFilled(address.landmark),
    isFilled(address.houseFlatNo),
    isFilled(address.pincode),
    isFilled(family.fatherName),
    isFilled(family.motherName),
    isFilled(family.parentMobile),
    isFilled(family.fatherAlive),
    isFilled(family.motherAlive),
    isFilled(family.brothers),
    isFilled(family.marriedBrothers),
    isFilled(family.sisters),
    isFilled(family.marriedSisters),
    isFilled(family.nativeRegion),
    isFilled(family.nativeVillage),
    isFilled(education.highestEducation),
    isFilled(education.college),
    isFilled(education.occupation),
    isFilled(education.designation),
    isFilled(education.company),
    isFilled(education.workingCity),
    isFilled(education.annualIncome),
    photos.some((uri) => uri !== null),
    isFilled(idType) && isFilled(idNumber) && idDocument !== null,
  ];

  const activeChecks =
    basicInfo.physicalDisability === "Yes"
      ? checks
      : [...checks.slice(0, 13), ...checks.slice(14)];

  const completed = activeChecks.filter(Boolean).length;
  return Math.round((completed / activeChecks.length) * 100);
}

export function getProfileCompletion(state: CompletionSnapshot): {
  isComplete: boolean;
  missingSteps: IncompleteStep[];
  firstIncompleteRoute: IncompleteStep["route"];
} {
  const {
    basicInfo,
    address,
    family,
    education,
    photos,
    idType,
    idNumber,
    idDocument,
  } = state;

  const missingSteps: IncompleteStep[] = [];

  const basicDone =
    isFilled(basicInfo.fullName) &&
    isFilled(basicInfo.email) &&
    isFilled(basicInfo.dob) &&
    isFilled(basicInfo.timeOfBirth) &&
    isFilled(basicInfo.placeOfBirth) &&
    isFilled(basicInfo.subCaste) &&
    isFilled(basicInfo.gender) &&
    isFilled(basicInfo.maritalStatus) &&
    isFilled(basicInfo.height) &&
    isFilled(basicInfo.weight) &&
    isFilled(basicInfo.bloodGroup) &&
    isFilled(basicInfo.complexion) &&
    isFilled(basicInfo.physicalDisability) &&
    (basicInfo.physicalDisability !== "Yes" ||
      isFilled(basicInfo.disabilityDetails)) &&
    isFilled(basicInfo.diet) &&
    isFilled(basicInfo.spectacles);

  if (!basicDone) {
    missingSteps.push({
      key: "basic-info",
      label: "Basic Details",
      route: "/(onboarding)/basic-info",
    });
  }

  const addressDone =
    isFilled(address.country) &&
    isFilled(address.state) &&
    isFilled(address.city) &&
    isFilled(address.landmark) &&
    isFilled(address.houseFlatNo) &&
    isFilled(address.pincode);

  if (!addressDone) {
    missingSteps.push({
      key: "address",
      label: "Address",
      route: "/(onboarding)/address",
    });
  }

  const familyDone =
    isFilled(family.fatherName) &&
    isFilled(family.motherName) &&
    isFilled(family.parentMobile) &&
    isFilled(family.fatherAlive) &&
    isFilled(family.motherAlive) &&
    isFilled(family.brothers) &&
    isFilled(family.marriedBrothers) &&
    isFilled(family.sisters) &&
    isFilled(family.marriedSisters) &&
    isFilled(family.nativeRegion) &&
    isFilled(family.nativeVillage);

  if (!familyDone) {
    missingSteps.push({
      key: "family-background",
      label: "Family",
      route: "/(onboarding)/family-background",
    });
  }

  const educationDone =
    isFilled(education.highestEducation) &&
    isFilled(education.college) &&
    isFilled(education.occupation) &&
    isFilled(education.designation) &&
    isFilled(education.company) &&
    isFilled(education.workingCity) &&
    isFilled(education.annualIncome);

  if (!educationDone) {
    missingSteps.push({
      key: "education-career",
      label: "Education & Profession",
      route: "/(onboarding)/education-career",
    });
  }

  const photosAndIdDone =
    photos.some((uri) => uri !== null) &&
    isFilled(idType) &&
    isFilled(idNumber) &&
    idDocument !== null;

  if (!photosAndIdDone) {
    missingSteps.push({
      key: "photos",
      label: "Photos & ID Verification",
      route: "/(onboarding)/photos",
    });
  }

  return {
    isComplete: missingSteps.length === 0,
    missingSteps,
    firstIncompleteRoute: missingSteps[0]?.route ?? "/(onboarding)/basic-info",
  };
}