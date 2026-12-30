import type { Gender } from "../utils/matching";
import type { PlanCode, ProfileFamily } from "./user";

export interface MatchQuery {
  search?: string;
  city?: string;
  plan?: PlanCode;
  education?: string;
  verified?: boolean;
  minAge?: number;
  maxAge?: number;
  gender?: Gender;
  page?: number;
  limit?: number;
}

export interface ProfileExpectations {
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
}

export interface MatchProfile {
  id: string;
  name: string;
  age: number;
  heightInches: number;
  heightLabel: string;
  city: string;
  state: string;
  country: string;
  subCaste: string;
  education: string;
  profession: string;
  workCity: string;
  earning: string;
  diet: string;
  maritalStatus: string;
  manglik: string;
  managedByLabel: string;
  profileCode: string;
  postedDate: string;
  verified: boolean;
  photoLocked: boolean;
  photoUrl?: string;
  photoIds?: string[];
  primaryPhotoId?: string | null;
  gender: Gender;
  memberId?: string;
  dobLabel?: string;
  birthTime?: string;
  about?: string;
  jobLocation?: string;
  nativePlace?: string;
  weightLabel?: string;
  bloodGroup?: string;
  complexion?: string;
  physicalDisability?: string;
  spectacles?: string;
  photos?: string[];
  family?: Partial<ProfileFamily> & Record<string, string | undefined>;
  expectations?: ProfileExpectations;
}

export interface AppliedFilters {
  ageRange: [number, number] | null;
  heightRange: [number, number] | null;
  diet: string;
  maritalStatus: string;
  subCaste: string;
  manglik: string;
  country: string;
  state: string;
  city: string;
  education: string;
  earning: string;
}

export type RequestStatus = "accepted" | "received" | "sent" | "declined";

export interface ConnectionRequest {
  id: string;
  profileId: string;
  name: string;
  age: number;
  heightLabel: string;
  city: string;
  education: string;
  previewMessage: string;
  status: RequestStatus;
  photoUrl?: string;
}