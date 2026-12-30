import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ADMIN_TOKEN_KEY, apiClient, getApiErrorMessage } from "../api/client";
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
  password?: string;
  role: TeamRole;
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

interface MembersContextValue {
  members: MemberRecord[];
  activities: ActivityFeedItem[];
  reports: ReportRecord[];
  teamMembers: TeamMemberRecord[];
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  toggleMemberSuspension: (memberId: string) => Promise<AccountStatus | null>;
  togglePhotoVisibility: (memberId: string, photoId: string) => Promise<void>;
  updateMemberProfile: (
    memberId: string,
    updates: MemberProfileUpdate
  ) => Promise<void>;
  updateVerificationStatus: (
    memberId: string,
    status: VerificationStatus,
    reason?: string
  ) => Promise<void>;
  updateReportStatus: (reportId: string, status: ReportStatus) => Promise<void>;
  addTeamMember: (input: TeamMemberInput) => Promise<TeamMemberRecord>;
  updateTeamMember: (teamId: string, input: TeamMemberInput) => Promise<void>;
  toggleTeamMemberStatus: (teamId: string) => Promise<TeamStatus | null>;
}

const MembersContext = createContext<MembersContextValue | null>(null);

const EMPTY_PERMS: TeamPermissions = {
  usersProfile: "None",
  verification: "None",
  subscriptionPayment: "None",
  blogsNotification: "None",
  reports: "None",
  masterData: "None",
};

function mapBackendMember(raw: Record<string, unknown>): MemberRecord {
  const id = String(raw.id ?? "");
  const name = String(raw.name ?? "");
  return {
    id,
    name: name || "Member",
    gender: raw.gender === "Female" ? "Female" : "Male",
    age: Number(raw.age ?? 0) || 0,
    city: String(raw.city ?? ""),
    plan:
      raw.plan === "Silver" || raw.plan === "Gold" ? raw.plan : "Free",
    verificationStatus:
      raw.verification_status === "Verified" || raw.verification_status === "Pending"
        ? raw.verification_status
        : "Not Submitted",
    accountStatus: raw.account_status === "Suspended" ? "Suspended" : "Active",
    joined: String(raw.created_at ?? ""),
    about: String(raw.about ?? ""),
    photos: [],
    personal: {
      mobile: String(raw.mobile ?? ""),
      email: String(raw.email ?? ""),
      placeOfBirth: String(raw.city ?? ""),
    },
    address: { city: String(raw.city ?? "") },
    educationProfession: {
      education: String(raw.education ?? ""),
      profession: String(raw.profession ?? ""),
    },
    subscriptions: [],
    requests: [],
  } as unknown as MemberRecord;
}

function mapBackendActivity(raw: Record<string, unknown>): ActivityFeedItem {
  const toneRaw = String(raw.tone ?? "orange");
  const tone: ActivityTone =
    toneRaw === "green" || toneRaw === "red" || toneRaw === "yellow"
      ? toneRaw
      : "orange";
  return {
    id: String(raw.id ?? ""),
    actorName: String(raw.actor_name ?? "System"),
    actorId: String(raw.actor_id ?? ""),
    actionText: String(raw.action_text ?? ""),
    targetName: raw.target_name ? String(raw.target_name) : undefined,
    targetId: raw.target_id ? String(raw.target_id) : undefined,
    timestamp: String(raw.created_at ?? ""),
    tone,
  };
}

function mapBackendReport(raw: Record<string, unknown>): ReportRecord {
  const prio = String(raw.priority ?? "Medium");
  const status = String(raw.status ?? "In Process");
  return {
    id: String(raw.id ?? ""),
    ticket: String(raw.ticket ?? ""),
    memberId: String(raw.member_id ?? ""),
    issue: String(raw.issue ?? ""),
    description: String(raw.description ?? ""),
    priority: prio === "High" || prio === "Low" ? prio : "Medium",
    status:
      status === "Solved" || status === "Escalated" ? status : "In Process",
    createdAt: String(raw.created_at ?? ""),
  };
}

function mapBackendTeam(raw: Record<string, unknown>): TeamMemberRecord {
  const perms =
    raw.permissions && typeof raw.permissions === "object"
      ? (raw.permissions as Record<string, unknown>)
      : {};
  const level = (v: unknown): PermissionLevel =>
    v === "Manage" || v === "View" ? v : "None";
  const roleRaw = String(raw.role ?? "Support");
  const role: TeamRole =
    roleRaw === "Super Admin" ||
    roleRaw === "Admin" ||
    roleRaw === "Finance"
      ? roleRaw
      : "Support";

  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? ""),
    role,
    mobile: String(raw.mobile ?? ""),
    email: String(raw.email ?? ""),
    permissions: {
      usersProfile: level(perms.usersProfile),
      verification: level(perms.verification),
      subscriptionPayment: level(perms.subscriptionPayment),
      blogsNotification: level(perms.blogsNotification),
      reports: level(perms.reports),
      masterData: level(perms.masterData),
    },
    lastActive: String(raw.last_active_at ?? "Never"),
    status: raw.status === "Inactive" ? "Inactive" : "Active",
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
    if (!localStorage.getItem(ADMIN_TOKEN_KEY)) return;
    setLoading(true);
    setError(null);
    try {
      const [mRes, aRes, rRes, tRes] = await Promise.allSettled([
        apiClient.get<{ members: Array<Record<string, unknown>> }>(
          "/admin/members?limit=100"
        ),
        apiClient.get<{ activity: Array<Record<string, unknown>> }>(
          "/admin/activity?limit=100"
        ),
        apiClient.get<{ reports: Array<Record<string, unknown>> }>(
          "/admin/reports"
        ),
        apiClient.get<{ team: Array<Record<string, unknown>> }>("/admin/team"),
      ]);

      if (mRes.status === "fulfilled") {
        setMembers((mRes.value.data.members ?? []).map(mapBackendMember));
      }
      if (aRes.status === "fulfilled") {
        setActivities((aRes.value.data.activity ?? []).map(mapBackendActivity));
      }
      if (rRes.status === "fulfilled") {
        setReports((rRes.value.data.reports ?? []).map(mapBackendReport));
      }
      if (tRes.status === "fulfilled") {
        setTeamMembers((tRes.value.data.team ?? []).map(mapBackendTeam));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load admin data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const toggleMemberSuspension = async (
    memberId: string
  ): Promise<AccountStatus | null> => {
    const target = members.find((m) => m.id === memberId);
    if (!target) return null;
    const nextStatus: AccountStatus =
      target.accountStatus === "Active" ? "Suspended" : "Active";
    await apiClient.patch(`/admin/members/${memberId}/status`, {
      status: nextStatus,
    });
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, accountStatus: nextStatus } : m))
    );
    return nextStatus;
  };

  const togglePhotoVisibility = async (memberId: string, photoId: string) => {
    const member = members.find((m) => m.id === memberId);
    const photo = member?.photos?.find((p) => p.id === photoId);
    const nextVisible = photo ? !photo.visible : false;
    await apiClient.patch(`/media/${photoId}/visibility`, {
      isVisible: nextVisible,
    });
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              photos: m.photos.map((p) =>
                p.id === photoId ? { ...p, visible: nextVisible } : p
              ),
            }
          : m
      )
    );
  };

  const updateMemberProfile = async (
    memberId: string,
    updates: MemberProfileUpdate
  ) => {
    await apiClient.put("/profile/me", {
      name: updates.name,
      age: updates.age,
      city: updates.city,
      education: updates.education,
      profession: updates.profession,
      about: updates.about,
    });
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              name: updates.name,
              age: updates.age,
              city: updates.city,
              about: updates.about,
            }
          : m
      )
    );
  };

  const updateVerificationStatus = async (
    memberId: string,
    status: VerificationStatus,
    reason?: string
  ) => {
    const action = status === "Verified" ? "approve" : "reject";
    await apiClient.patch(`/admin/verification/${memberId}`, {
      action,
      reason,
    });
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId ? { ...m, verificationStatus: status } : m
      )
    );
  };

  const updateReportStatus = async (reportId: string, status: ReportStatus) => {
    await apiClient.patch(`/admin/reports/${reportId}`, { status });
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status } : r))
    );
  };

  const addTeamMember = async (
    input: TeamMemberInput
  ): Promise<TeamMemberRecord> => {
    const res = await apiClient.post<{ id: string }>("/admin/team", {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      mobile: input.mobile.trim(),
      password: input.password || "ChangeMe@123",
      role: input.role,
      permissions: input.permissions ?? EMPTY_PERMS,
    });
    await refreshAll();
    return {
      id: res.data.id,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      mobile: input.mobile.trim(),
      role: input.role,
      permissions: input.permissions,
      lastActive: "Just now",
      status: "Active",
    };
  };

  const updateTeamMember = async (teamId: string, input: TeamMemberInput) => {
    await apiClient.patch(`/admin/team/${teamId}`, {
      name: input.name.trim(),
      mobile: input.mobile.trim(),
      role: input.role,
      permissions: input.permissions,
    });
    await refreshAll();
  };

  const toggleTeamMemberStatus = async (
    teamId: string
  ): Promise<TeamStatus | null> => {
    const target = teamMembers.find((t) => t.id === teamId);
    if (!target) return null;
    const nextStatus: TeamStatus =
      target.status === "Active" ? "Inactive" : "Active";
    await apiClient.patch(`/admin/team/${teamId}`, { status: nextStatus });
    setTeamMembers((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, status: nextStatus } : t))
    );
    return nextStatus;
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