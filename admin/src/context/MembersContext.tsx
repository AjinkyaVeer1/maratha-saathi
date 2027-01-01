import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiClient, getApiErrorMessage } from "../api/client";
import { adminApi } from "../services/adminApi";
import type {
  AccountStatus,
  MemberRecord,
  VerificationStatus,
} from "../types/member";

export type ActivityTone = "orange" | "red" | "yellow" | "green";

export interface ActivityFeedItem {
  id: string;
  actorName: string;
  actorId: string;
  actionText: string;
  targetName?: string;
  targetId?: string;
  timestamp: string;
  tone: ActivityTone;
}

export type ReportPriority = "High" | "Medium" | "Low";
export type ReportStatus = "In Process" | "Solved" | "Escalated";

export interface ReportRecord {
  id: string;
  ticket: string;
  memberId: string;
  issue: string;
  description: string;
  priority: ReportPriority;
  status: ReportStatus;
  createdAt: string;
}

export type TeamRole = "Super Admin" | "Admin" | "Support" | "Finance";
export type PermissionLevel = "None" | "View" | "Manage";
export type TeamStatus = "Active" | "Inactive";

export interface TeamPermissions {
  usersProfile: PermissionLevel;
  verification: PermissionLevel;
  subscriptionPayment: PermissionLevel;
  blogsNotification: PermissionLevel;
  reports: PermissionLevel;
  masterData: PermissionLevel;
}

export interface TeamMemberRecord {
  id: string;
  name: string;
  role: TeamRole;
  mobile: string;
  email: string;
  permissions: TeamPermissions;
  lastActive: string;
  status: TeamStatus;
}

export interface TeamMemberInput {
  name: string;
  mobile: string;
  email: string;
  role: TeamRole;
  password?: string;
  permissions: TeamPermissions;
}

export interface MemberProfileUpdate {
  name: string;
  age: number;
  city: string;
  mobile: string;
  email: string;
  education: string;
  profession: string;
  about: string;
}

interface NewActivityInput {
  actorName: string;
  actorId: string;
  actionText: string;
  targetName?: string;
  targetId?: string;
  tone: ActivityTone;
  timestamp?: string;
}

interface MembersContextValue {
  members: MemberRecord[];
  activities: ActivityFeedItem[];
  reports: ReportRecord[];
  teamMembers: TeamMemberRecord[];
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  addActivity: (entry: NewActivityInput) => void;
  toggleMemberSuspension: (memberId: string) => Promise<AccountStatus | null>;
  togglePhotoVisibility: (memberId: string, photoId: string) => Promise<void>;
  updateMemberProfile: (
    memberId: string,
    updates: MemberProfileUpdate,
  ) => Promise<void>;
  updateVerificationStatus: (
    memberId: string,
    status: VerificationStatus,
    reason?: string,
  ) => Promise<void>;
  updateReportStatus: (reportId: string, status: ReportStatus) => Promise<void>;
  addTeamMember: (input: TeamMemberInput) => Promise<TeamMemberRecord | null>;
  updateTeamMember: (teamId: string, input: TeamMemberInput) => Promise<void>;
  toggleTeamMemberStatus: (teamId: string) => Promise<TeamStatus | null>;
}

const MembersContext = createContext<MembersContextValue | null>(null);

function formatNowTimestamp(): string {
  const now = new Date();
  const time = now
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
  return `Today, ${time}`;
}

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

function strField(
  obj: Record<string, unknown>,
  key: string,
  fallback = "",
): string {
  const val = obj[key];
  return typeof val === "string" ? val : fallback;
}

function normalizeMember(
  raw: Record<string, unknown>,
  index: number,
): MemberRecord {
  const addrJson = parseJsonObject(raw.address_json ?? raw.address);
  const famJson = parseJsonObject(raw.family_json ?? raw.family);
  const prefsJson = parseJsonObject(raw.preferences_json ?? raw.expectations);
  const rawPersonal = parseJsonObject(raw.personal);
  const rawEdu = parseJsonObject(raw.educationProfession);

  const city = String(raw.city ?? addrJson.city ?? "");
  const name = String(raw.name ?? "");

  const parsedAge = Number(raw.age);
  const age = Number.isFinite(parsedAge) && parsedAge > 0 ? parsedAge : 0;

  const genderRaw = String(raw.gender ?? "Male");
  const gender = (
    genderRaw === "Female" || genderRaw === "Other" ? genderRaw : "Male"
  ) as MemberRecord["gender"];

  const managedRaw = String(raw.managedBy ?? raw.managed_by ?? "Self");
  const managedBy = (
    managedRaw === "Family" || managedRaw === "Parent" ? managedRaw : "Self"
  ) as MemberRecord["managedBy"];

  const verificationRaw = String(
    raw.verificationStatus ?? raw.verification_status ?? "Not Submitted",
  );
  const verificationStatus: VerificationStatus =
    verificationRaw === "Verified" || verificationRaw === "Pending"
      ? verificationRaw
      : "Not Submitted";

  const accountRaw = String(
    raw.accountStatus ?? raw.account_status ?? "Active",
  );
  const accountStatus: AccountStatus =
    accountRaw === "Suspended" ? "Suspended" : "Active";

  const planRaw = String(raw.plan ?? "Free");
  const plan = (
    planRaw === "Gold" || planRaw === "Silver" ? planRaw : "Free"
  ) as MemberRecord["plan"];

  const personal: MemberRecord["personal"] = {
    mobile: strField(rawPersonal, "mobile", String(raw.mobile ?? "")),
    email: strField(rawPersonal, "email", String(raw.email ?? "")),
    dob: strField(rawPersonal, "dob", String(raw.dob ?? "")),
    timeOfBirth: strField(rawPersonal, "timeOfBirth", ""),
    placeOfBirth: strField(rawPersonal, "placeOfBirth", city),
    maritalStatus: strField(
      rawPersonal,
      "maritalStatus",
      String(raw.marital_status ?? ""),
    ),
    bloodGroup: strField(rawPersonal, "bloodGroup", ""),
    complexion: strField(rawPersonal, "complexion", ""),
    height: strField(rawPersonal, "height", ""),
    weight: strField(rawPersonal, "weight", ""),
    manglik: strField(rawPersonal, "manglik", ""),
    physicalDisability: strField(rawPersonal, "physicalDisability", ""),
    diet: strField(rawPersonal, "diet", ""),
    spectacles: strField(rawPersonal, "spectacles", ""),
  };

  const address: MemberRecord["address"] = {
    country: strField(addrJson, "country", "India"),
    state: strField(addrJson, "state", ""),
    city: strField(addrJson, "city", city),
    landmark: strField(addrJson, "landmark", ""),
    houseFlatNo: strField(addrJson, "houseFlatNo", ""),
    pincode: strField(addrJson, "pincode", ""),
  };

  const family: MemberRecord["family"] = {
    fatherName: strField(famJson, "fatherName", ""),
    motherName: strField(famJson, "motherName", ""),
    parentMobile: strField(famJson, "parentMobile", ""),
    brothers: strField(famJson, "brothers", ""),
    sisters: strField(famJson, "sisters", ""),
    nativeRegion: strField(famJson, "nativeRegion", ""),
    nativeVillage: strField(famJson, "nativeVillage", ""),
    wealth: strField(famJson, "wealth", ""),
    relatives: strField(famJson, "relatives", ""),
  };

  const educationProfession: MemberRecord["educationProfession"] = {
    education: strField(rawEdu, "education", String(raw.education ?? "")),
    profession: strField(rawEdu, "profession", String(raw.profession ?? "")),
    jobLocation: strField(rawEdu, "jobLocation", ""),
    annualIncome: strField(rawEdu, "annualIncome", ""),
  };

  const expectations: MemberRecord["expectations"] = {
    age: strField(prefsJson, "age", ""),
    height: strField(prefsJson, "height", ""),
    diet: strField(prefsJson, "diet", ""),
    maritalStatus: strField(prefsJson, "maritalStatus", ""),
    caste: strField(prefsJson, "caste", ""),
    manglik: strField(prefsJson, "manglik", ""),
    preferredCountry: strField(prefsJson, "preferredCountry", ""),
    preferredCity: strField(prefsJson, "preferredCity", ""),
    education: strField(prefsJson, "education", ""),
    earning: strField(prefsJson, "earning", ""),
  };

  return {
    ...(raw as unknown as MemberRecord),
    id: String(raw.id ?? `MS-${index + 1}`),
    name,
    age,
    gender,
    city,
    managedBy,
    subCaste: String(raw.subCaste ?? raw.sub_caste ?? "—"),
    plan,
    verificationStatus,
    accountStatus,
    profileCompletion: Number(
      raw.profileCompletion ?? raw.profile_completion ?? 0,
    ),
    joined: String(
      raw.joined ?? raw.joinedDate ?? raw.joined_date ?? raw.created_at ?? "—",
    ),
    about: String(raw.about ?? ""),
    personal,
    address,
    family,
    educationProfession,
    expectations,
    photos: Array.isArray(raw.photos)
      ? (raw.photos as MemberRecord["photos"])
      : [],
    subscriptions: Array.isArray(raw.subscriptions)
      ? (raw.subscriptions as MemberRecord["subscriptions"])
      : [],
    requests: Array.isArray(raw.requests)
      ? (raw.requests as MemberRecord["requests"])
      : [],
  };
}

function normalizeActivity(
  raw: Record<string, unknown>,
  index: number,
): ActivityFeedItem {
  const toneRaw = String(raw.tone ?? "orange");
  const tone: ActivityTone =
    toneRaw === "red" || toneRaw === "yellow" || toneRaw === "green"
      ? toneRaw
      : "orange";

  return {
    id: String(raw.id ?? `act-${index}`),
    actorName: String(raw.actorName ?? raw.actor_name ?? "Member"),
    actorId: String(raw.actorId ?? raw.actor_id ?? ""),
    actionText: String(raw.actionText ?? raw.action_text ?? raw.action ?? ""),
    targetName:
      typeof (raw.targetName ?? raw.target_name) === "string"
        ? String(raw.targetName ?? raw.target_name)
        : undefined,
    targetId:
      typeof (raw.targetId ?? raw.target_id) === "string"
        ? String(raw.targetId ?? raw.target_id)
        : undefined,
    timestamp: String(raw.timestamp ?? raw.created_at ?? ""),
    tone,
  };
}

function normalizeReport(
  raw: Record<string, unknown>,
  index: number,
): ReportRecord {
  const priorityRaw = String(raw.priority ?? "Medium");
  const priority: ReportPriority =
    priorityRaw === "High" || priorityRaw === "Low" ? priorityRaw : "Medium";

  const statusRaw = String(raw.status ?? "In Process");
  const status: ReportStatus =
    statusRaw === "Solved" || statusRaw === "Escalated"
      ? statusRaw
      : "In Process";

  return {
    id: String(raw.id ?? `rep-${index}`),
    ticket: String(raw.ticket ?? raw.ticket_no ?? raw.id ?? ""),
    memberId: String(raw.memberId ?? raw.member_id ?? ""),
    issue: String(raw.issue ?? ""),
    description: String(raw.description ?? ""),
    priority,
    status,
    createdAt: String(raw.createdAt ?? raw.created_at ?? ""),
  };
}

function normalizeTeamMember(
  raw: Record<string, unknown>,
  index: number,
): TeamMemberRecord {
  const roleRaw = String(raw.role ?? "Support");
  const role: TeamRole =
    roleRaw === "Super Admin" || roleRaw === "Admin" || roleRaw === "Finance"
      ? roleRaw
      : "Support";

  const statusRaw = String(raw.status ?? "Active");
  const status: TeamStatus = statusRaw === "Inactive" ? "Inactive" : "Active";

  const perms = (raw.permissions ?? {}) as Record<string, unknown>;
  const toLevel = (v: unknown): PermissionLevel =>
    v === "Manage" || v === "View" ? v : "None";

  return {
    id: String(raw.id ?? `TM-${1001 + index}`),
    name: String(raw.name ?? ""),
    role,
    mobile: String(raw.mobile ?? ""),
    email: String(raw.email ?? ""),
    permissions: {
      usersProfile: toLevel(perms.usersProfile),
      verification: toLevel(perms.verification),
      subscriptionPayment: toLevel(perms.subscriptionPayment),
      blogsNotification: toLevel(perms.blogsNotification),
      reports: toLevel(perms.reports),
      masterData: toLevel(perms.masterData),
    },
    lastActive: String(raw.lastActive ?? raw.last_active ?? "--"),
    status,
  };
}

export function MembersProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [activities, setActivities] = useState<ActivityFeedItem[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [membersRes, activitiesRes, reportsRes, teamRes] =
        await Promise.allSettled([
          adminApi.getMembers({ limit: 200 }),
          adminApi.getActivity(50),
          adminApi.getReports(),
          adminApi.getTeam(),
        ]);

      if (membersRes.status === "fulfilled") {
        const list = Array.isArray(membersRes.value.members)
          ? membersRes.value.members
          : [];
        setMembers(list.map(normalizeMember));
      }
      if (activitiesRes.status === "fulfilled") {
        setActivities(
          (activitiesRes.value.activity ?? []).map(normalizeActivity),
        );
      }
      if (reportsRes.status === "fulfilled") {
        setReports((reportsRes.value.reports ?? []).map(normalizeReport));
      }
      if (teamRes.status === "fulfilled") {
        setTeamMembers((teamRes.value.team ?? []).map(normalizeTeamMember));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load admin records."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const addActivity = (entry: NewActivityInput) => {
    const newItem: ActivityFeedItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      actorName: entry.actorName,
      actorId: entry.actorId,
      actionText: entry.actionText,
      targetName: entry.targetName,
      targetId: entry.targetId,
      timestamp: entry.timestamp ?? formatNowTimestamp(),
      tone: entry.tone,
    };
    setActivities((prev) => [newItem, ...prev]);
  };

  const toggleMemberSuspension = async (
    memberId: string,
  ): Promise<AccountStatus | null> => {
    const target = members.find((member) => member.id === memberId);
    if (!target) return null;

    const nextStatus: AccountStatus =
      target.accountStatus === "Active" ? "Suspended" : "Active";

    setMembers((prev) =>
      prev.map((member) =>
        member.id === memberId
          ? { ...member, accountStatus: nextStatus }
          : member,
      ),
    );

    try {
      await adminApi.updateMemberStatus(memberId, nextStatus);
    } catch (err) {
      setMembers((prev) =>
        prev.map((member) =>
          member.id === memberId
            ? { ...member, accountStatus: target.accountStatus }
            : member,
        ),
      );
      setError(getApiErrorMessage(err, "Could not update member status."));
      return null;
    }

    addActivity({
      actorName: target.name,
      actorId: target.id,
      actionText:
        nextStatus === "Suspended"
          ? "Account suspended by admin"
          : "Account reactivated by admin",
      tone: nextStatus === "Suspended" ? "red" : "green",
    });

    return nextStatus;
  };

  const togglePhotoVisibility = async (memberId: string, photoId: string) => {
    const target = members.find((member) => member.id === memberId);
    const photos = Array.isArray(target?.photos) ? target.photos : [];
    const targetPhoto = photos.find((photo) => photo.id === photoId);
    if (!target || !targetPhoto) return;

    const nextVisible = !targetPhoto.visible;

    setMembers((prev) =>
      prev.map((member) =>
        member.id !== memberId
          ? member
          : {
              ...member,
              photos: (Array.isArray(member.photos) ? member.photos : []).map(
                (photo) =>
                  photo.id === photoId
                    ? { ...photo, visible: nextVisible }
                    : photo,
              ),
            },
      ),
    );

    try {
      await apiClient.patch(`/admin/members/${memberId}/photos/${photoId}`, {
        visible: nextVisible,
      });
    } catch (err) {
      setMembers((prev) =>
        prev.map((member) =>
          member.id !== memberId
            ? member
            : {
                ...member,
                photos: (Array.isArray(member.photos) ? member.photos : []).map(
                  (photo) =>
                    photo.id === photoId
                      ? { ...photo, visible: targetPhoto.visible }
                      : photo,
                ),
              },
        ),
      );
      setError(getApiErrorMessage(err, "Could not update photo visibility."));
      return;
    }

    addActivity({
      actorName: target.name,
      actorId: target.id,
      actionText: nextVisible
        ? `${targetPhoto.label} visibility turned on by admin`
        : `${targetPhoto.label} visibility restricted by admin`,
      tone: nextVisible ? "green" : "orange",
    });
  };

  const updateMemberProfile = async (
    memberId: string,
    updates: MemberProfileUpdate,
  ) => {
    const target = members.find((member) => member.id === memberId);
    if (!target) return;

    setMembers((prev) =>
      prev.map((member) =>
        member.id !== memberId
          ? member
          : {
              ...member,
              name: updates.name,
              age: updates.age,
              city: updates.city,
              about: updates.about,
              personal: {
                ...(member.personal ?? {}),
                mobile: updates.mobile,
                email: updates.email,
                placeOfBirth: updates.city,
              },
              address: {
                ...(member.address ?? {}),
                city: updates.city,
              },
              educationProfession: {
                ...(member.educationProfession ?? {}),
                education: updates.education,
                profession: updates.profession,
              },
            },
      ),
    );

    try {
      await apiClient.patch(`/admin/members/${memberId}`, updates);
    } catch (err) {
      setMembers((prev) =>
        prev.map((member) => (member.id === memberId ? target : member)),
      );
      setError(getApiErrorMessage(err, "Could not update member profile."));
      return;
    }

    addActivity({
      actorName: updates.name,
      actorId: target.id,
      actionText: "Profile details updated by admin",
      tone: "yellow",
    });
  };

  const updateVerificationStatus = async (
    memberId: string,
    status: VerificationStatus,
    reason?: string,
  ) => {
    const target = members.find((member) => member.id === memberId);
    if (!target || target.verificationStatus === status) return;

    setMembers((prev) =>
      prev.map((member) =>
        member.id === memberId
          ? { ...member, verificationStatus: status }
          : member,
      ),
    );

    try {
      const action = status === "Verified" ? "approve" : "reject";
      await adminApi.decideVerification(memberId, action, reason);
    } catch (err) {
      setMembers((prev) =>
        prev.map((member) =>
          member.id === memberId
            ? { ...member, verificationStatus: target.verificationStatus }
            : member,
        ),
      );
      setError(
        getApiErrorMessage(err, "Could not update verification status."),
      );
      return;
    }

    addActivity({
      actorName: target.name,
      actorId: target.id,
      actionText:
        status === "Verified"
          ? "ID verification approved by admin"
          : status === "Not Submitted"
            ? "ID verification rejected by admin"
            : "ID verification marked pending",
      tone:
        status === "Verified"
          ? "green"
          : status === "Not Submitted"
            ? "orange"
            : "yellow",
    });
  };

  const updateReportStatus = async (reportId: string, status: ReportStatus) => {
    const targetReport = reports.find((item) => item.id === reportId);
    if (!targetReport || targetReport.status === status) return;

    setReports((prev) =>
      prev.map((item) => (item.id === reportId ? { ...item, status } : item)),
    );

    try {
      await adminApi.updateReport(reportId, status);
    } catch (err) {
      setReports((prev) =>
        prev.map((item) => (item.id === reportId ? targetReport : item)),
      );
      setError(getApiErrorMessage(err, "Could not update report status."));
      return;
    }

    const targetMember = members.find(
      (member) => member.id === targetReport.memberId,
    );
    addActivity({
      actorName: targetMember?.name ?? "Member",
      actorId: targetReport.memberId,
      actionText: `Report ticket #${targetReport.ticket} marked ${status}`,
      tone:
        status === "Solved"
          ? "green"
          : status === "Escalated"
            ? "red"
            : "yellow",
    });
  };

  const addTeamMember = async (
    input: TeamMemberInput,
  ): Promise<TeamMemberRecord | null> => {
    try {
      const createdRes = await adminApi.createTeamMember({
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        mobile: input.mobile.trim(),
        password: input.password ?? "",
        role: input.role,
        permissions: { ...input.permissions },
      });
      const created: TeamMemberRecord = {
        id: createdRes.id,
        name: input.name.trim(),
        mobile: input.mobile.trim(),
        email: input.email.trim().toLowerCase(),
        role: input.role,
        permissions: { ...input.permissions },
        lastActive: "Invited just now",
        status: "Active",
      };
      setTeamMembers((prev) => [...prev, created]);
      addActivity({
        actorName: created.name,
        actorId: created.id,
        actionText: `Invited to team as ${created.role}`,
        tone: "green",
      });
      return created;
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not add team member."));
      return null;
    }
  };

  const updateTeamMember = async (teamId: string, input: TeamMemberInput) => {
    const target = teamMembers.find((member) => member.id === teamId);
    if (!target) return;

    try {
      await adminApi.updateTeamMember(teamId, {
        name: input.name.trim(),
        mobile: input.mobile.trim(),
        email: input.email.trim().toLowerCase(),
        role: input.role,
        permissions: { ...input.permissions },
      });
      setTeamMembers((prev) =>
        prev.map((member) =>
          member.id === teamId
            ? {
                ...member,
                name: input.name.trim(),
                mobile: input.mobile.trim(),
                email: input.email.trim().toLowerCase(),
                role: input.role,
                permissions: { ...input.permissions },
              }
            : member,
        ),
      );
      addActivity({
        actorName: input.name.trim(),
        actorId: teamId,
        actionText: `Team access updated (${input.role})`,
        tone: "yellow",
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not update team member."));
    }
  };

  const toggleTeamMemberStatus = async (
    teamId: string,
  ): Promise<TeamStatus | null> => {
    const target = teamMembers.find((member) => member.id === teamId);
    if (!target) return null;

    const nextStatus: TeamStatus =
      target.status === "Active" ? "Inactive" : "Active";

    try {
      await adminApi.updateTeamMember(teamId, { status: nextStatus });
      setTeamMembers((prev) =>
        prev.map((member) =>
          member.id === teamId ? { ...member, status: nextStatus } : member,
        ),
      );
      addActivity({
        actorName: target.name,
        actorId: target.id,
        actionText:
          nextStatus === "Active"
            ? "Team account activated"
            : "Team account deactivated",
        tone: nextStatus === "Active" ? "green" : "red",
      });
      return nextStatus;
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not update team member status."));
      return null;
    }
  };

  return (
    <MembersContext.Provider
      value={{
        members,
        activities,
        reports,
        teamMembers,
        loading,
        error,
        refreshAll,
        addActivity,
        toggleMemberSuspension,
        togglePhotoVisibility,
        updateMemberProfile,
        updateVerificationStatus,
        updateReportStatus,
        addTeamMember,
        updateTeamMember,
        toggleTeamMemberStatus,
      }}
    >
      {children}
    </MembersContext.Provider>
  );
}

export function useMembers() {
  const ctx = useContext(MembersContext);
  if (!ctx) {
    throw new Error("useMembers must be used within MembersProvider");
  }
  return ctx;
}
