export type PlanCode = "Free" | "Silver" | "Gold";
export type VerificationStatus = "Not Submitted" | "Pending" | "Verified";
export type ManagedBy = "self" | "family";
export type ProfileRelation = "son" | "daughter" | "sibling" | "relative";
export type PhotoVisibility = "all" | "premium";
export type KycDocumentType = "PAN" | "Aadhaar" | "Passport" | "Driving License";

export interface AuthUser {
  id: string;
  name: string;
  mobile: string;
  plan: PlanCode;
  verificationStatus: VerificationStatus;
  onboardingCompleted: boolean;
}

export interface ProfileAddress {
  country: string;
  state: string;
  city: string;
  landmark: string;
  houseFlatNo: string;
  pincode: string;
}

export interface ProfileFamily {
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

export interface PrivacyPreferences {
  photoVisibility?: PhotoVisibility;
  showIncome?: boolean;
  showHoroscope?: boolean;
  showFamilyDetails?: boolean;
  hideFromSearch?: boolean;
}

export interface NotificationPreferences {
  newRequests?: boolean;
  requestAccepted?: boolean;
  matchAlerts?: boolean;
  verificationUpdates?: boolean;
  planAndOffers?: boolean;
  pushEnabled?: boolean;
  smsAlerts?: boolean;
}

export interface PendingPolicy {
  id: string;
  title: string;
  slug: string;
  version: string;
}

export interface MediaRecord {
  id: string;
  kind: "photo" | "kyc_pan" | string;
  key?: string;
  created_at?: string;
}