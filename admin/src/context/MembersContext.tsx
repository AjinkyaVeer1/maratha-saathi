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
  addActivity: (entry: NewActivityInput) => void;
  toggleMemberSuspension: (memberId: string) => AccountStatus | null;
  togglePhotoVisibility: (memberId: string, photoId: string) => void;
  updateMemberProfile: (memberId: string, updates: MemberProfileUpdate) => void;
  updateVerificationStatus: (
    memberId: string,
    status: VerificationStatus
  ) => void;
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

  // Interleave buckets so event types alternate naturally like the live feed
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

export function MembersProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<MemberRecord[]>(INITIAL_MEMBERS);
  const [activities, setActivities] = useState<ActivityFeedItem[]>(() =>
    buildInitialActivities(INITIAL_MEMBERS)
  );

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

  return (
    <MembersContext.Provider
      value={{
        members,
        activities,
        addActivity,
        toggleMemberSuspension,
        togglePhotoVisibility,
        updateMemberProfile,
        updateVerificationStatus,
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