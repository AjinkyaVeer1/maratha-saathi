import { create } from "zustand";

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

  setManagedBy: (role: ManagedBy) => void;
  setRelation: (relation: ProfileRelation | null) => void;
  setMobileNumber: (phone: string) => void;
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

export const useOnboardingStore = create<OnboardingState>((set) => ({
  managedBy: null,
  relation: null,
  mobileNumber: "",
  memberId: "MS260926",
  verificationStatus: "verified",
  basicInfo: initialBasicInfo,
  address: initialAddress,
  family: initialFamily,
  education: initialEducation,
  photos: [null, null, null],
  photoVisibility: "premium",
  idType: "PAN Card",
  idNumber: "",
  idDocument: null,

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

  resetOnboarding: () =>
    set({
      managedBy: null,
      relation: null,
      mobileNumber: "",
      memberId: "MS260926",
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

const isFilled = (value: string) => value.trim().length > 0;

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