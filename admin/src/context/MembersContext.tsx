import { createContext, type ReactNode, useContext, useState } from "react";
import { INITIAL_MEMBERS } from "../data/membersMock";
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
  addActivity: (entry: NewActivityInput) => void;
  toggleMemberSuspension: (memberId: string) => AccountStatus | null;
  togglePhotoVisibility: (memberId: string, photoId: string) => void;
  updateMemberProfile: (memberId: string, updates: MemberProfileUpdate) => void;
  updateVerificationStatus: (
    memberId: string,
    status: VerificationStatus
  ) => void;
  updateReportStatus: (reportId: string, status: ReportStatus) => void;
  addTeamMember: (input: TeamMemberInput) => TeamMemberRecord;
  updateTeamMember: (teamId: string, input: TeamMemberInput) => void;
  toggleTeamMemberStatus: (teamId: string) => TeamStatus | null;
}

const MembersContext = createContext<MembersContextValue | null>(null);

const INITIAL_TEAM_MEMBERS: TeamMemberRecord[] = [
  {
    id: "TM-1001",
    name: "Tanmay Kalbhor",
    role: "Super Admin",
    mobile: "9563254784",
    email: "tanmay@marathasaathi.com",
    permissions: {
      usersProfile: "Manage",
      verification: "Manage",
      subscriptionPayment: "Manage",
      blogsNotification: "Manage",
      reports: "Manage",
      masterData: "Manage",
    },
    lastActive: "Now",
    status: "Active",
  },
  {
    id: "TM-1002",
    name: "Shantanu Gagare",
    role: "Admin",
    mobile: "9563254784",
    email: "shantanu@marathasaathi.com",
    permissions: {
      usersProfile: "Manage",
      verification: "Manage",
      subscriptionPayment: "Manage",
      blogsNotification: "Manage",
      reports: "Manage",
      masterData: "Manage",
    },
    lastActive: "2 hr Ago",
    status: "Active",
  },
  {
    id: "TM-1003",
    name: "Poorva Pande",
    role: "Support",
    mobile: "9563254784",
    email: "poorva@marathasaathi.com",
    permissions: {
      usersProfile: "None",
      verification: "Manage",
      subscriptionPayment: "None",
      blogsNotification: "None",
      reports: "Manage",
      masterData: "None",
    },
    lastActive: "Yesterday",
    status: "Active",
  },
  {
    id: "TM-1004",
    name: "Ajinkya Veer",
    role: "Finance",
    mobile: "9563254784",
    email: "ajinkya@marathasaathi.com",
    permissions: {
      usersProfile: "None",
      verification: "None",
      subscriptionPayment: "Manage",
      blogsNotification: "None",
      reports: "None",
      masterData: "None",
    },
    lastActive: "3 Days Ago",
    status: "Inactive",
  },
];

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

function buildInitialActivities(members: MemberRecord[]): ActivityFeedItem[] {
  const sentItems: ActivityFeedItem[] = [];
  const verificationItems: ActivityFeedItem[] = [];
  const upgradeItems: ActivityFeedItem[] = [];
  const acceptedItems: ActivityFeedItem[] = [];

  members.forEach((member) => {
    const firstSent = member.requests.find((req) => req.category === "Sent");
    if (firstSent) {
      sentItems.push({
        id: `init-sent-${member.id}-${firstSent.id}`,
        actorName: member.name,
        actorId: member.id,
        actionText: "Sent request to",
        targetName: firstSent.name,
        targetId: firstSent.targetMemberId ?? firstSent.userId,
        timestamp: firstSent.dateLabel,
        tone: "orange",
      });
    }

    if (member.verificationStatus === "Verified") {
      verificationItems.push({
        id: `init-ver-${member.id}`,
        actorName: member.name,
        actorId: member.id,
        actionText: "PAN Card approved by admin",
        timestamp: member.joined,
        tone: "red",
      });
    }

    if (member.plan !== "Free") {
      upgradeItems.push({
        id: `init-plan-${member.id}`,
        actorName: member.name,
        actorId: member.id,
        actionText: `Upgraded to ${member.plan}`,
        timestamp: member.subscriptions[0]?.started ?? member.joined,
        tone: "yellow",
      });
    }

    const firstAccepted = member.requests.find(
      (req) => req.category === "Accepted"
    );
    if (firstAccepted) {
      acceptedItems.push({
        id: `init-acc-${member.id}-${firstAccepted.id}`,
        actorName: firstAccepted.name,
        actorId: firstAccepted.targetMemberId ?? firstAccepted.userId,
        actionText: "accepted request of",
        targetName: member.name,
        targetId: member.id,
        timestamp: firstAccepted.dateLabel,
        tone: "green",
      });
    }
  });

  const interleaved: ActivityFeedItem[] = [];
  const maxLen = Math.max(
    sentItems.length,
    verificationItems.length,
    upgradeItems.length,
    acceptedItems.length
  );

  for (let i = 0; i < maxLen; i += 1) {
    if (sentItems[i]) interleaved.push(sentItems[i]);
    if (verificationItems[i]) interleaved.push(verificationItems[i]);
    if (upgradeItems[i]) interleaved.push(upgradeItems[i]);
    if (acceptedItems[i]) interleaved.push(acceptedItems[i]);
  }

  return interleaved.slice(0, 24);
}

function buildInitialReports(members: MemberRecord[]): ReportRecord[] {
  if (members.length === 0) return [];

  const memberAt = (index: number) => members[index % members.length];

  const seeds: Array<{
    ticket: string;
    memberIdx: number;
    issue: string;
    description: string;
    priority: ReportPriority;
    status: ReportStatus;
    createdAt: string;
  }> = [
    {
      ticket: "2568",
      memberIdx: 0,
      issue: "Fake or Misleading Profile",
      description:
        "I found the profile called Pooja Bhosale, ID - MS160926 is a fake profile please take necessary action against it.",
      priority: "High",
      status: "In Process",
      createdAt: "Today, 11:20 AM",
    },
    {
      ticket: "2569",
      memberIdx: 1,
      issue: "Fake or Misleading Profile",
      description:
        "Profile details and uploaded photos do not appear to match the person listed during our introductory call.",
      priority: "Medium",
      status: "Solved",
      createdAt: "Yesterday, 4:15 PM",
    },
    {
      ticket: "2570",
      memberIdx: 2,
      issue: "Incorrect Contact Details",
      description:
        "The contact number listed on the profile appears unreachable when attempting to connect via family.",
      priority: "Low",
      status: "Solved",
      createdAt: "18 Dec 2026, 2:40 PM",
    },
    {
      ticket: "2571",
      memberIdx: 3,
      issue: "Inappropriate Messages",
      description:
        "Received repeated unsolicited messages after declining a connect request on the mobile app.",
      priority: "High",
      status: "Escalated",
      createdAt: "17 Dec 2026, 6:05 PM",
    },
    {
      ticket: "2572",
      memberIdx: 4,
      issue: "Duplicate Profile",
      description:
        "The same biodata and family details appear across two separate accounts under slightly different names.",
      priority: "Medium",
      status: "In Process",
      createdAt: "16 Dec 2026, 1:10 PM",
    },
    {
      ticket: "2573",
      memberIdx: 5,
      issue: "Misleading Income Information",
      description:
        "Employer and annual income stated on the profile contradict details shared by the family.",
      priority: "Medium",
      status: "Escalated",
      createdAt: "15 Dec 2026, 10:30 AM",
    },
    {
      ticket: "2574",
      memberIdx: 6,
      issue: "Photo Visibility Issue",
      description:
        "Restricted gallery photo remained visible on the match card preview before the request was accepted.",
      priority: "Low",
      status: "Solved",
      createdAt: "14 Dec 2026, 3:50 PM",
    },
    {
      ticket: "2575",
      memberIdx: 7,
      issue: "Payment / Plan Not Activated",
      description:
        "UPI payment succeeded for the Silver plan but contact details remain locked on the app.",
      priority: "High",
      status: "In Process",
      createdAt: "13 Dec 2026, 9:45 AM",
    },
    {
      ticket: "2576",
      memberIdx: 0,
      issue: "Account Recovery Request",
      description:
        "Unable to receive OTP on the registered mobile number after switching handsets.",
      priority: "Low",
      status: "In Process",
      createdAt: "12 Dec 2026, 5:25 PM",
    },
    {
      ticket: "2577",
      memberIdx: 2,
      issue: "Harassment / Abuse",
      description:
        "Reported abusive language sent during an active chat conversation; requesting immediate moderation review.",
      priority: "High",
      status: "Escalated",
      createdAt: "11 Dec 2026, 8:15 PM",
    },
  ];

  return seeds.map((seed, idx) => ({
    id: `rep-${idx + 1}`,
    ticket: seed.ticket,
    memberId: memberAt(seed.memberIdx).id,
    issue: seed.issue,
    description: seed.description,
    priority: seed.priority,
    status: seed.status,
    createdAt: seed.createdAt,
  }));
}

export function MembersProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<MemberRecord[]>(INITIAL_MEMBERS);
  const [activities, setActivities] = useState<ActivityFeedItem[]>(() =>
    buildInitialActivities(INITIAL_MEMBERS)
  );
  const [reports, setReports] = useState<ReportRecord[]>(() =>
    buildInitialReports(INITIAL_MEMBERS)
  );
  const [teamMembers, setTeamMembers] =
    useState<TeamMemberRecord[]>(INITIAL_TEAM_MEMBERS);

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

  const toggleMemberSuspension = (memberId: string): AccountStatus | null => {
    const target = members.find((member) => member.id === memberId);
    if (!target) return null;

    const nextStatus: AccountStatus =
      target.accountStatus === "Active" ? "Suspended" : "Active";

    setMembers((prev) =>
      prev.map((member) =>
        member.id === memberId
          ? { ...member, accountStatus: nextStatus }
          : member
      )
    );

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

  const togglePhotoVisibility = (memberId: string, photoId: string) => {
    const target = members.find((member) => member.id === memberId);
    const targetPhoto = target?.photos.find((photo) => photo.id === photoId);

    setMembers((prev) =>
      prev.map((member) => {
        if (member.id !== memberId) return member;
        return {
          ...member,
          photos: member.photos.map((photo) =>
            photo.id === photoId ? { ...photo, visible: !photo.visible } : photo
          ),
        };
      })
    );

    if (!target || !targetPhoto) return;

    const nextVisible = !targetPhoto.visible;
    addActivity({
      actorName: target.name,
      actorId: target.id,
      actionText: nextVisible
        ? `${targetPhoto.label} visibility turned on by admin`
        : `${targetPhoto.label} visibility restricted by admin`,
      tone: nextVisible ? "green" : "orange",
    });
  };

  const updateMemberProfile = (
    memberId: string,
    updates: MemberProfileUpdate
  ) => {
    const target = members.find((member) => member.id === memberId);

    setMembers((prev) =>
      prev.map((member) => {
        if (member.id !== memberId) return member;
        return {
          ...member,
          name: updates.name,
          age: updates.age,
          city: updates.city,
          about: updates.about,
          personal: {
            ...member.personal,
            mobile: updates.mobile,
            email: updates.email,
            placeOfBirth: updates.city,
          },
          address: {
            ...member.address,
            city: updates.city,
          },
          educationProfession: {
            ...member.educationProfession,
            education: updates.education,
            profession: updates.profession,
          },
        };
      })
    );

    if (!target) return;

    addActivity({
      actorName: updates.name,
      actorId: target.id,
      actionText: "Profile details updated by admin",
      tone: "yellow",
    });
  };

  const updateVerificationStatus = (
    memberId: string,
    status: VerificationStatus
  ) => {
    const target = members.find((member) => member.id === memberId);

    setMembers((prev) =>
      prev.map((member) =>
        member.id === memberId
          ? { ...member, verificationStatus: status }
          : member
      )
    );

    if (!target || target.verificationStatus === status) return;

    addActivity({
      actorName: target.name,
      actorId: target.id,
      actionText:
        status === "Verified"
          ? "PAN Card approved by admin"
          : status === "Not Submitted"
            ? "ID verification rejected by admin"
            : "ID verification marked pending",
      tone:
        status === "Verified"
          ? "red"
          : status === "Not Submitted"
            ? "orange"
            : "yellow",
    });
  };

  const updateReportStatus = (reportId: string, status: ReportStatus) => {
    const targetReport = reports.find((item) => item.id === reportId);
    if (!targetReport) return;

    setReports((prev) =>
      prev.map((item) => (item.id === reportId ? { ...item, status } : item))
    );

    if (targetReport.status === status) return;

    const targetMember = members.find(
      (member) => member.id === targetReport.memberId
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

  const addTeamMember = (input: TeamMemberInput): TeamMemberRecord => {
    const nextNumber = 1001 + teamMembers.length;
    const newMember: TeamMemberRecord = {
      id: `TM-${nextNumber}`,
      name: input.name.trim(),
      mobile: input.mobile.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role,
      permissions: { ...input.permissions },
      lastActive: "Invited just now",
      status: "Active",
    };

    setTeamMembers((prev) => [...prev, newMember]);

    addActivity({
      actorName: newMember.name,
      actorId: newMember.id,
      actionText: `Invited to team as ${newMember.role}`,
      tone: "green",
    });

    return newMember;
  };

  const updateTeamMember = (teamId: string, input: TeamMemberInput) => {
    const target = teamMembers.find((member) => member.id === teamId);
    if (!target) return;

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
          : member
      )
    );

    addActivity({
      actorName: input.name.trim(),
      actorId: teamId,
      actionText: `Team access updated (${input.role})`,
      tone: "yellow",
    });
  };

  const toggleTeamMemberStatus = (teamId: string): TeamStatus | null => {
    const target = teamMembers.find((member) => member.id === teamId);
    if (!target) return null;

    const nextStatus: TeamStatus =
      target.status === "Active" ? "Inactive" : "Active";

    setTeamMembers((prev) =>
      prev.map((member) =>
        member.id === teamId ? { ...member, status: nextStatus } : member
      )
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
  };

  return (
    <MembersContext.Provider
      value={{
        members,
        activities,
        reports,
        teamMembers,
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