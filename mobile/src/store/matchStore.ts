import { create } from "zustand";
import { interestService } from "../services/interest.service";
import { matchService, type MatchQuery } from "../services/match.service";
import { profileService } from "../services/profile.service";
import {
  filterOppositeGenderMatches,
  type Gender,
  getOppositeGender,
} from "../utils/matching";
import { useAuthStore } from "./authStore";

export interface ProfileFamilyDetails {
  fatherName: string;
  motherName: string;
  brothers: string;
  sisters: string;
  nativeRegion: string;
  nativeVillage: string;
  familyWealth: string;
  familyRelatives: string;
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

  // Optional rich detail fields for 12.x View Profile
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
  family?: ProfileFamilyDetails;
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

export interface PartnerPreferences {
  ageRange: [number, number];
  heightRange: [number, number];
  diet: string;
  maritalStatus: string;
  subCaste: string;
  manglik: string;
  preferredCity: string;
  preferredCountry: string;
  education: string;
  earning: string;
}

export type RequestStatus = "accepted" | "received" | "sent" | "declined";

export interface ConnectionRequest {
  id: string;
  profileId: string;
  conversationId?: string;
  name: string;
  age: number;
  heightLabel: string;
  city: string;
  education: string;
  previewMessage: string;
  status: RequestStatus;
  photoUrl?: string;
  loginMobile?: string;
  formMobile?: string;
}

export type NotificationCategory = "matches" | "system";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  category: NotificationCategory;
  isUnread: boolean;
  isSystemBadge?: boolean;
  photoUrl?: string;
  targetScreen?: string | null;
  targetId?: string | null;
}

export type MembershipPlanId = "free" | "silver" | "gold";

export interface PlanConfig {
  id: MembershipPlanId;
  name: string;
  price: number;
  durationMonths: number;
  durationLabel: string;
  validityLabel: string;
  badge?: string;
  features: string[];
}

export const PLAN_OPTIONS: PlanConfig[] = [
  {
    id: "free",
    name: "Free Plan",
    price: 0,
    durationMonths: 0,
    durationLabel: "forever",
    validityLabel: "Free forever",
    features: [
      "Create/Edit Profile",
      "ID Verification",
      "Browse Profiles",
      "Receive Interests",
    ],
  },
  {
    id: "silver",
    name: "Silver",
    price: 990,
    durationMonths: 6,
    durationLabel: "6 months",
    validityLabel: "Valid for 6 months",
    badge: "Most Popular",
    features: [
      "Create/Edit Profile",
      "ID Verification",
      "Browse Profiles",
      "Receive Interests",
      "Send Interest",
      "Connect With Matches",
      "Access Contact Details",
      "Set Photo Visibility",
    ],
  },
  {
    id: "gold",
    name: "Gold",
    price: 1490,
    durationMonths: 12,
    durationLabel: "12 months",
    validityLabel: "Valid for 12 months",
    badge: "Best Value",
    features: [
      "Create/Edit Profile",
      "ID Verification",
      "Browse Profiles",
      "Receive Interests",
      "Send Interest",
      "Connect With Matches",
      "Access Contact Details",
      "Set Photo Visibility",
    ],
  },
];

export type SupportTicketStatus = "In Process" | "Solved";

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  issueType: string;
  description: string;
  dateLabel: string;
  status: SupportTicketStatus;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatFutureDate(monthsToAdd: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() + monthsToAdd);
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function formatTodayDayMonth(): string {
  const date = new Date();
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

function parseBackendDate(raw: unknown): Date | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const s = raw.trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)
    ? `${s.replace(" ", "T")}Z`
    : s;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : new Date(ms);
}

function formatPostedDate(raw: unknown): string {
  const date = parseBackendDate(raw);
  if (!date) return "";
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function formatRelativeTime(raw: unknown): string {
  const date = parseBackendDate(raw);
  if (!date) return "";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diffMin < 2) return "Just Now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} Hr`;
  if (diffHr < 48) return "Yesterday";
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

function parseJsonRecord(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object") return raw as Record<string, unknown>;
  if (typeof raw !== "string" || !raw.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function str(raw: unknown): string {
  return typeof raw === "string" ? raw.trim() : "";
}

function canonicalConversationId(a: string, b: string): string {
  const [first, second] = a <= b ? [a, b] : [b, a];
  return `CONV-${first}-${second}`;
}

export const DEFAULT_AGE_RANGE: [number, number] = [26, 30];
export const DEFAULT_HEIGHT_RANGE: [number, number] = [65, 70]; // 5.5 to 5.10

export function formatHeightDots(totalInches: number): string {
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}.${inches}`;
}

export function formatHeightDisplay(totalInches: number): string {
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}.${inches} ft`;
}

function mapFamilyDetails(rawFamily: unknown): ProfileFamilyDetails | undefined {
  const fam = parseJsonRecord(rawFamily);
  if (Object.keys(fam).length === 0) return undefined;

  const fatherName = str(fam.fatherName);
  const fatherAlive = str(fam.fatherAlive);
  const motherName = str(fam.motherName);
  const motherAlive = str(fam.motherAlive);
  const brothers = str(fam.brothers);
  const marriedBrothers = str(fam.marriedBrothers);
  const sisters = str(fam.sisters);
  const marriedSisters = str(fam.marriedSisters);

  return {
    fatherName: fatherAlive
      ? `${fatherName}${fatherName ? " " : ""}(${fatherAlive === "Yes" ? "Alive" : "Passed Away"})`
      : fatherName,
    motherName: motherAlive
      ? `${motherName}${motherName ? " " : ""}(${motherAlive === "Yes" ? "Alive" : "Passed Away"})`
      : motherName,
    brothers: marriedBrothers
      ? `${brothers}, (${marriedBrothers} Married)`
      : brothers,
    sisters: marriedSisters
      ? `${sisters}, (${marriedSisters} Married)`
      : sisters,
    nativeRegion: str(fam.nativeRegion),
    nativeVillage: str(fam.nativeVillage),
    familyWealth: str(fam.familyWealth),
    familyRelatives: str(fam.familyRelatives),
  };
}

function mapBackendProfile(raw: Record<string, unknown>): MatchProfile {
  const id = String(raw.id ?? "");
  const heightCm =
    typeof raw.height_cm === "number" && raw.height_cm > 0
      ? raw.height_cm
      : 0;
  const heightInches = heightCm > 0 ? Math.round(heightCm / 2.54) : 0;
  const photoIds = Array.isArray(raw.photoIds)
    ? raw.photoIds.map((pid) => String(pid)).filter(Boolean)
    : [];
  const city = str(raw.city);
  const profileFor = str(raw.profile_for);
  const managedByLabel =
    profileFor === "family"
      ? "Family"
      : profileFor === "self"
        ? "Self"
        : "Member";
  const family = mapFamilyDetails(raw.family_json);
  const address = parseJsonRecord(raw.address_json);
  const age =
    typeof raw.age === "number" && Number.isFinite(raw.age) ? raw.age : 0;
  const gender: Gender = raw.gender === "Female" ? "Female" : "Male";

  return {
    id,
    gender,
    name: str(raw.name) || "Member",
    age,
    heightInches,
    heightLabel: heightInches > 0 ? formatHeightDisplay(heightInches) : "",
    city,
    state: str(raw.state) || str(address.state),
    country: str(raw.country) || str(address.country),
    subCaste: str(raw.sub_caste),
    education: str(raw.education),
    profession: str(raw.profession),
    workCity: str(raw.work_city) || city,
    earning: str(raw.income_range),
    diet: str(raw.diet),
    maritalStatus: str(raw.marital_status),
    manglik: str(raw.manglik_status),
    managedByLabel,
    profileCode: id.replace(/^MS-/i, "").slice(-4),
    postedDate: formatPostedDate(raw.created_at),
    verified: raw.verification_status === "Verified",
    photoLocked: raw.photo_visibility === "premium",
    photoIds,
    primaryPhotoId: photoIds[0] ?? null,
    memberId: id,
    dobLabel: str(raw.dob) || undefined,
    about: str(raw.about) || undefined,
    nativePlace: family?.nativeVillage || family?.nativeRegion || undefined,
    family,
  };
}

function mapBackendRequest(
  raw: Record<string, unknown>,
  status: RequestStatus
): ConnectionRequest {
  const defaultPreview =
    status === "accepted"
      ? "Contact details shared."
      : status === "received"
        ? "Sent you a connect request."
        : status === "sent"
          ? "Awaiting response."
          : "Previously declined.";

  const senderId = str(raw.sender_id);
  const receiverId = str(raw.receiver_id);
  const peerId = str(raw.peer_id) || senderId || receiverId;
  const explicitConvId = str(raw.conversation_id);
  const conversationId =
    status === "accepted"
      ? explicitConvId ||
        (senderId && receiverId ? canonicalConversationId(senderId, receiverId) : undefined)
      : undefined;

  return {
    id: String(raw.id ?? ""),
    profileId: peerId,
    conversationId,
    name: str(raw.peer_name) || "Member",
    age: typeof raw.peer_age === "number" ? raw.peer_age : 0,
    heightLabel: "",
    city: str(raw.peer_city),
    education: "",
    previewMessage: str(raw.message) || defaultPreview,
    status,
    loginMobile: str(raw.peer_login_mobile) || undefined,
    formMobile: str(raw.peer_form_mobile) || undefined,
  };
}

function mapBackendNotification(raw: Record<string, unknown>): NotificationItem {
  const title = str(raw.title) || "Update";
  const targetScreen = str(raw.target_screen) || null;
  const lowerTitle = title.toLowerCase();
  const isMatchAlert =
    targetScreen === "Requests" ||
    targetScreen === "Chat" ||
    lowerTitle.includes("request") ||
    lowerTitle.includes("match");
  const category: NotificationCategory = isMatchAlert ? "matches" : "system";

  return {
    id: String(raw.id ?? ""),
    title,
    body: str(raw.body),
    timeLabel: formatRelativeTime(raw.created_at),
    category,
    isUnread: raw.is_read === 0 || raw.is_read === false,
    isSystemBadge: category === "system",
    targetScreen,
    targetId: str(raw.target_id) || null,
  };
}

export const INITIAL_PROFILES: MatchProfile[] = [];

export const EMPTY_APPLIED_FILTERS: AppliedFilters = {
  ageRange: null,
  heightRange: null,
  diet: "",
  maritalStatus: "",
  subCaste: "",
  manglik: "",
  country: "",
  state: "",
  city: "",
  education: "",
  earning: "",
};

const DEFAULT_PREFERENCES: PartnerPreferences = {
  ageRange: DEFAULT_AGE_RANGE,
  heightRange: DEFAULT_HEIGHT_RANGE,
  diet: "Vegetarian",
  maritalStatus: "Unmarried",
  subCaste: "",
  manglik: "No",
  preferredCity: "",
  preferredCountry: "",
  education: "",
  earning: "",
};

export function filterProfiles(
  profiles: MatchProfile[],
  filters: AppliedFilters | null,
  currentUserGender?: string | null
): MatchProfile[] {
  const baseProfiles =
    currentUserGender !== undefined
      ? filterOppositeGenderMatches(profiles, currentUserGender)
      : profiles;

  if (!filters) return baseProfiles;

  return baseProfiles.filter((p) => {
    if (
      filters.ageRange &&
      (p.age < filters.ageRange[0] || p.age > filters.ageRange[1])
    ) {
      return false;
    }
    if (
      filters.heightRange &&
      p.heightInches > 0 &&
      (p.heightInches < filters.heightRange[0] ||
        p.heightInches > filters.heightRange[1])
    ) {
      return false;
    }
    if (filters.diet && p.diet && p.diet !== filters.diet) return false;
    if (
      filters.maritalStatus &&
      p.maritalStatus &&
      p.maritalStatus !== filters.maritalStatus
    ) {
      return false;
    }
    if (filters.subCaste && p.subCaste !== filters.subCaste) return false;
    if (
      filters.manglik &&
      filters.manglik !== "Prefer Not to Say" &&
      p.manglik &&
      p.manglik !== filters.manglik
    ) {
      return false;
    }
    if (filters.country && p.country && p.country !== filters.country) {
      return false;
    }
    if (filters.state && p.state && p.state !== filters.state) return false;
    if (
      filters.city &&
      !p.city.toLowerCase().includes(filters.city.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.education &&
      !p.education.toLowerCase().includes(filters.education.toLowerCase())
    ) {
      return false;
    }
    if (filters.earning && p.earning && p.earning !== filters.earning) {
      return false;
    }
    return true;
  });
}

export function countActiveFilterFields(filters: AppliedFilters | null): number {
  if (!filters) return 0;
  let count = 0;
  if (filters.ageRange) count += 1;
  if (filters.heightRange) count += 1;
  if (filters.diet) count += 1;
  if (filters.maritalStatus) count += 1;
  if (filters.subCaste) count += 1;
  if (filters.manglik) count += 1;
  if (filters.country) count += 1;
  if (filters.state) count += 1;
  if (filters.city) count += 1;
  if (filters.education) count += 1;
  if (filters.earning) count += 1;
  return count;
}

let profilesReqSeq = 0;

interface MatchState {
  profiles: MatchProfile[];
  savedIds: string[];
  savedProfiles: MatchProfile[];
  appliedFilters: AppliedFilters | null;
  preferences: PartnerPreferences;
  preferencesSet: boolean;
  isPaidMember: boolean;
  activePlan: MembershipPlanId;
  planExpiryLabel: string;
  requests: ConnectionRequest[];
  notifications: NotificationItem[];
  supportTickets: SupportTicket[];

  loadingProfiles: boolean;
  loadingSaved: boolean;
  loadingRequests: boolean;
  loadingNotifications: boolean;
  error: string | null;

  fetchProfiles: (filters?: AppliedFilters | null) => Promise<void>;
  fetchProfileDetail: (profileId: string) => Promise<MatchProfile | null>;
  fetchSaved: () => Promise<void>;
  fetchRequests: () => Promise<void>;
  fetchNotifications: () => Promise<void>;

  toggleSaved: (profileId: string) => void;
  setAppliedFilters: (filters: AppliedFilters | null) => void;
  clearFilterKey: (key: keyof AppliedFilters) => void;
  savePreferences: (prefs: PartnerPreferences) => void;
  setPaidMember: (paid: boolean) => void;
  selectPlan: (planId: MembershipPlanId) => void;

  sendConnectRequest: (
    profileId: string,
    currentUserGender?: string | null
  ) => ConnectionRequest | null;
  acceptRequest: (requestId: string) => void;
  declineRequest: (requestId: string) => void;
  cancelRequest: (requestId: string) => void;
  acceptAgainRequest: (requestId: string) => void;

  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => Promise<void>;
  addSupportTicket: (issueType: string, description: string) => SupportTicket;
  reset: () => void;
}

export const useMatchStore = create<MatchState>((set, get) => ({
  profiles: [],
  savedIds: [],
  savedProfiles: [],
  appliedFilters: null,
  preferences: DEFAULT_PREFERENCES,
  preferencesSet: false,
  isPaidMember: false,
  activePlan: "free",
  planExpiryLabel: "",
  requests: [],
  notifications: [],
  supportTickets: [],

  loadingProfiles: false,
  loadingSaved: false,
  loadingRequests: false,
  loadingNotifications: false,
  error: null,

  fetchProfiles: async (filtersArg) => {
    if (!useAuthStore.getState().token) return;
    const reqId = (profilesReqSeq += 1);
    const active = filtersArg !== undefined ? filtersArg : get().appliedFilters;

    const query: MatchQuery = { limit: 50 };
    if (active?.city) query.city = active.city;
    if (active?.education) query.education = active.education;
    if (active?.ageRange) {
      query.minAge = active.ageRange[0];
      query.maxAge = active.ageRange[1];
    }

    set({ loadingProfiles: true, error: null });
    try {
      const res = await matchService.getMatches(query);
      if (reqId !== profilesReqSeq) return;
      const mapped = res.matches.map(mapBackendProfile).filter((p) => p.id);
      set({ profiles: mapped, loadingProfiles: false });
    } catch (err) {
      if (reqId !== profilesReqSeq) return;
      set({
        loadingProfiles: false,
        error: err instanceof Error ? err.message : "Failed to load matches.",
      });
    }
  },

  fetchProfileDetail: async (profileId) => {
    if (!useAuthStore.getState().token) return null;
    try {
      const res = await matchService.getProfileById(profileId);
      const detail = mapBackendProfile(res.profile);
      set((state) => ({
        profiles: state.profiles.some((p) => p.id === detail.id)
          ? state.profiles.map((p) =>
              p.id === detail.id ? { ...p, ...detail } : p
            )
          : [...state.profiles, detail],
        savedProfiles: state.savedProfiles.some((p) => p.id === detail.id)
          ? state.savedProfiles.map((p) =>
              p.id === detail.id ? { ...p, ...detail } : p
            )
          : state.savedProfiles,
      }));
      return detail;
    } catch {
      return null;
    }
  },

  fetchSaved: async () => {
    if (!useAuthStore.getState().token) return;
    set({ loadingSaved: true });
    try {
      const res = await matchService.getSaved();
      const mapped = res.matches.map(mapBackendProfile).filter((p) => p.id);
      set({
        savedProfiles: mapped,
        savedIds: mapped.map((p) => p.id),
        loadingSaved: false,
      });
    } catch (err) {
      set({
        loadingSaved: false,
        error:
          err instanceof Error ? err.message : "Failed to load saved profiles.",
      });
    }
  },

  fetchRequests: async () => {
    if (!useAuthStore.getState().token) return;
    set({ loadingRequests: true });
    try {
      const [receivedRes, sentRes, acceptedRes] = await Promise.all([
        interestService.list("received"),
        interestService.list("sent"),
        interestService.list("accepted"),
      ]);

      const accepted = acceptedRes.items.map((r) =>
        mapBackendRequest(r, "accepted")
      );
      const received = receivedRes.items.map((r) =>
        mapBackendRequest(r, "received")
      );
      const acceptedIds = new Set(accepted.map((r) => r.id));

      const sentAndDeclined: ConnectionRequest[] = [];
      for (const raw of sentRes.items) {
        const id = String(raw.id ?? "");
        if (!id || acceptedIds.has(id)) continue;
        const status = str(raw.status);
        if (status === "pending") {
          sentAndDeclined.push(mapBackendRequest(raw, "sent"));
        } else if (status === "rejected") {
          sentAndDeclined.push(mapBackendRequest(raw, "declined"));
        }
      }

      set({
        requests: [...accepted, ...received, ...sentAndDeclined],
        loadingRequests: false,
      });
    } catch (err) {
      set({
        loadingRequests: false,
        error:
          err instanceof Error ? err.message : "Failed to load requests.",
      });
    }
  },

  fetchNotifications: async () => {
    if (!useAuthStore.getState().token) return;
    set({ loadingNotifications: true });
    try {
      const res = await interestService.getNotifications();
      set({
        notifications: res.notifications
          .map(mapBackendNotification)
          .filter((n) => n.id),
        loadingNotifications: false,
      });
    } catch (err) {
      set({
        loadingNotifications: false,
        error:
          err instanceof Error ? err.message : "Failed to load notifications.",
      });
    }
  },

  toggleSaved: (profileId) => {
    const prevIds = get().savedIds;
    const prevProfiles = get().savedProfiles;
    const currentlySaved = prevIds.includes(profileId);

    const nextIds = currentlySaved
      ? prevIds.filter((id) => id !== profileId)
      : [...prevIds, profileId];

    let nextProfiles = prevProfiles;
    if (currentlySaved) {
      nextProfiles = prevProfiles.filter((p) => p.id !== profileId);
    } else {
      const found = get().profiles.find((p) => p.id === profileId);
      if (found && !prevProfiles.some((p) => p.id === profileId)) {
        nextProfiles = [found, ...prevProfiles];
      }
    }

    set({ savedIds: nextIds, savedProfiles: nextProfiles });

    if (!useAuthStore.getState().token) return;
    const op = currentlySaved
      ? matchService.unsaveProfile(profileId)
      : matchService.saveProfile(profileId);

    void op.catch((err) => {
      set({
        savedIds: prevIds,
        savedProfiles: prevProfiles,
        error:
          err instanceof Error ? err.message : "Could not update saved profile.",
      });
    });
  },

  setAppliedFilters: (filters) =>
    set({
      appliedFilters:
        filters && countActiveFilterFields(filters) > 0 ? filters : null,
    }),

  clearFilterKey: (key) =>
    set((state) => {
      if (!state.appliedFilters) return state;
      const next: AppliedFilters = {
        ...state.appliedFilters,
        [key]: key === "ageRange" || key === "heightRange" ? null : "",
      };
      return {
        appliedFilters: countActiveFilterFields(next) > 0 ? next : null,
      };
    }),

  savePreferences: (prefs) => {
    set({ preferences: prefs, preferencesSet: true });
    if (!useAuthStore.getState().token) return;
    void profileService
      .updatePreferences(prefs as unknown as Record<string, unknown>)
      .catch((err) => {
        set({
          error:
            err instanceof Error
              ? err.message
              : "Could not save partner preferences.",
        });
      });
  },

  setPaidMember: (paid) =>
    set({
      isPaidMember: paid,
      activePlan: paid ? "gold" : "free",
      planExpiryLabel: paid ? formatFutureDate(12) : "",
    }),

  selectPlan: (planId) => {
    const plan = PLAN_OPTIONS.find((item) => item.id === planId);
    const months = plan?.durationMonths ?? 0;
    set({
      activePlan: planId,
      isPaidMember: planId !== "free",
      planExpiryLabel: months > 0 ? formatFutureDate(months) : "",
    });
  },

  sendConnectRequest: (profileId, currentUserGender) => {
    const state = get();
    const profile =
      state.profiles.find((p) => p.id === profileId) ??
      state.savedProfiles.find((p) => p.id === profileId);
    if (!profile) return null;

    if (currentUserGender !== undefined) {
      const targetGender = getOppositeGender(currentUserGender);
      if (!targetGender || profile.gender !== targetGender) {
        return null;
      }
    }

    const existingSent = state.requests.find(
      (r) => r.profileId === profileId && r.status === "sent"
    );
    if (existingSent) return existingSent;

    const tempId = `r-${Date.now()}`;
    const newRequest: ConnectionRequest = {
      id: tempId,
      profileId: profile.id,
      name: profile.name,
      age: profile.age,
      heightLabel: profile.heightLabel,
      city: profile.city,
      education: profile.education,
      previewMessage: "Awaiting response.",
      status: "sent",
      photoUrl: profile.photoUrl,
    };

    const prevRequests = state.requests;
    set({ requests: [newRequest, ...prevRequests] });

    if (useAuthStore.getState().token) {
      void interestService
        .send(profileId)
        .then((res) => {
          set((cur) => ({
            requests: cur.requests.map((item) =>
              item.id === tempId ? { ...item, id: res.id } : item
            ),
          }));
        })
        .catch((err) => {
          set({
            requests: prevRequests,
            error:
              err instanceof Error
                ? err.message
                : "Could not send connect request.",
          });
        });
    }

    return newRequest;
  },

  acceptRequest: (requestId) => {
    const prev = get().requests;
    const currentUserId = useAuthStore.getState().user?.id ?? "";
    set({
      requests: prev.map((item) =>
        item.id === requestId
          ? {
              ...item,
              status: "accepted",
              conversationId:
                item.conversationId ||
                (currentUserId && item.profileId
                  ? canonicalConversationId(currentUserId, item.profileId)
                  : undefined),
              previewMessage: "Contact details shared.",
            }
          : item
      ),
    });

    if (!useAuthStore.getState().token) return;
    void interestService
      .respond(requestId, "accept")
      .then(() => get().fetchRequests())
      .catch((err) => {
        set({
          requests: prev,
          error:
            err instanceof Error ? err.message : "Could not accept request.",
        });
      });
  },

  declineRequest: (requestId) => {
    const prev = get().requests;
    set({
      requests: prev.map((item) =>
        item.id === requestId
          ? {
              ...item,
              status: "declined",
              previewMessage: "Previously declined.",
            }
          : item
      ),
    });

    if (!useAuthStore.getState().token) return;
    void interestService.respond(requestId, "reject").catch((err) => {
      set({
        requests: prev,
        error:
          err instanceof Error ? err.message : "Could not decline request.",
      });
    });
  },

  cancelRequest: (requestId) => {
    const prev = get().requests;
    set({ requests: prev.filter((item) => item.id !== requestId) });

    if (!useAuthStore.getState().token) return;
    void interestService.respond(requestId, "withdraw").catch((err) => {
      set({
        requests: prev,
        error:
          err instanceof Error ? err.message : "Could not cancel request.",
      });
    });
  },

  acceptAgainRequest: (requestId) => {
    const prev = get().requests;
    const currentUserId = useAuthStore.getState().user?.id ?? "";
    set({
      requests: prev.map((item) =>
        item.id === requestId
          ? {
              ...item,
              status: "accepted",
              conversationId:
                item.conversationId ||
                (currentUserId && item.profileId
                  ? canonicalConversationId(currentUserId, item.profileId)
                  : undefined),
              previewMessage: "Contact details shared.",
            }
          : item
      ),
    });

    if (!useAuthStore.getState().token) return;
    void interestService
      .respond(requestId, "accept")
      .then(() => get().fetchRequests())
      .catch((err) => {
        set({
          requests: prev,
          error:
            err instanceof Error ? err.message : "Could not accept request.",
        });
      });
  },

  markNotificationRead: (notificationId) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === notificationId ? { ...n, isUnread: false } : n
      ),
    }));

    if (!useAuthStore.getState().token) return;
    void interestService.markNotificationRead(notificationId).catch(() => {});
  },

  markAllNotificationsRead: async () => {
    const prev = get().notifications;
    set({ notifications: prev.map((n) => ({ ...n, isUnread: false })) });
    if (!useAuthStore.getState().token) return;
    try {
      await interestService.markAllNotificationsRead();
    } catch {
      set({ notifications: prev });
    }
  },

  addSupportTicket: (issueType, description) => {
    const trimmed = description.trim();
    const tempId = `t-${Date.now()}`;
    const tempNumber = String(2700 + get().supportTickets.length + 1);
    const ticket: SupportTicket = {
      id: tempId,
      ticketNumber: tempNumber,
      issueType,
      description: trimmed,
      dateLabel: formatTodayDayMonth(),
      status: "In Process",
    };
    set((state) => ({
      supportTickets: [ticket, ...state.supportTickets],
    }));

    if (useAuthStore.getState().token) {
      void matchService
        .reportIssue({ issue: issueType, description: trimmed })
        .then((res) => {
          set((cur) => ({
            supportTickets: cur.supportTickets.map((item) =>
              item.id === tempId
                ? { ...item, id: res.id, ticketNumber: res.ticket }
                : item
            ),
          }));
        })
        .catch(() => {});
    }

    return ticket;
  },

  reset: () =>
    set({
      profiles: [],
      savedIds: [],
      savedProfiles: [],
      appliedFilters: null,
      preferences: DEFAULT_PREFERENCES,
      preferencesSet: false,
      isPaidMember: false,
      activePlan: "free",
      planExpiryLabel: "",
      requests: [],
      notifications: [],
      supportTickets: [],
      loadingProfiles: false,
      loadingSaved: false,
      loadingRequests: false,
      loadingNotifications: false,
      error: null,
    }),
}));