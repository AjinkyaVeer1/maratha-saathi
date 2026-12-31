export const GENDER_OPTIONS = ["Male", "Female"] as const;
export const MANAGED_BY_OPTIONS = ["Self", "Family"] as const;
export const SUB_CASTE_OPTIONS = [
  "96 Kuli Maratha",
  "Maratha",
  "Kunbi",
  "Tirale Kunbi",
  "Deshmukh Maratha",
  "Kokani Maratha",
  "Kshatriya",
  "Other Maratha",
] as const;
export const PLAN_OPTIONS = ["Free", "Silver", "Gold"] as const;
export const STATUS_FILTER_OPTIONS = [
  "ID verified",
  "ID pending",
  "Incomplete profile",
  "Suspended",
] as const;

export type PlanType = "Gold" | "Silver" | "Free";
export type GenderType = "Male" | "Female";
export type ManagedByType = "Self" | "Family";
export type VerificationStatus = "Verified" | "Pending" | "Not Submitted";
export type AccountStatus = "Active" | "Suspended";
export type RequestCategory = "Accepted" | "Received" | "Sent" | "Declined";

export interface MemberPhotoItem {
  id: string;
  label: string;
  url: string | null;
  visible: boolean;
}

export interface MemberSubscriptionRecord {
  id: string;
  plan: Exclude<PlanType, "Free">;
  amount: string;
  method: string;
  upiReference: string;
  started: string;
  ends: string;
  status: "Active" | "Expired";
}

export interface MemberRequestItem {
  id: string;
  userId: string;
  targetMemberId?: string;
  name: string;
  age: number;
  managedBy: ManagedByType;
  subCaste: string;
  dateLabel: string;
  plan: PlanType;
  category: RequestCategory;
}

export interface MemberRecord {
  id: string;
  name: string;
  age: number;
  gender: GenderType;
  managedBy: ManagedByType;
  subCaste: string;
  plan: PlanType;
  verificationStatus: VerificationStatus;
  accountStatus: AccountStatus;
  profileCompletion: number;
  joined: string;
  city: string;
  avatarUrl: string | null;
  about: string;
  personal: {
    mobile: string;
    email: string;
    dob: string;
    timeOfBirth: string;
    placeOfBirth: string;
    maritalStatus: string;
    bloodGroup: string;
    complexion: string;
    height: string;
    weight: string;
    manglik: string;
    physicalDisability: string;
    diet: string;
    spectacles: string;
  };
  address: {
    country: string;
    state: string;
    city: string;
    landmark: string;
    houseFlatNo: string;
    pincode: string;
  };
  family: {
    fatherName: string;
    motherName: string;
    parentMobile: string;
    brothers: string;
    sisters: string;
    nativeRegion: string;
    nativeVillage: string;
    wealth: string;
    relatives: string;
  };
  educationProfession: {
    education: string;
    profession: string;
    jobLocation: string;
    annualIncome: string;
  };
  photos: MemberPhotoItem[];
  expectations: {
    age: string;
    height: string;
    diet: string;
    maritalStatus: string;
    caste: string;
    manglik: string;
    preferredCountry: string;
    preferredCity: string;
    education: string;
    earning: string;
  };
  subscriptions: MemberSubscriptionRecord[];
  requests: MemberRequestItem[];
  requestTotals: Record<RequestCategory, number>;
}

export interface MemberFilters {
  gender: string;
  managedBy: string;
  subCaste: string;
  plan: string;
  status: string;
}

