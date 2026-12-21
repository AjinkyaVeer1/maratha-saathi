import { createContext, type ReactNode, useContext, useState } from "react";
import { INITIAL_MEMBERS } from "../data/membersMock";
import type {
  AccountStatus,
  MemberRecord,
  VerificationStatus,
} from "../types/member";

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
  toggleMemberSuspension: (memberId: string) => AccountStatus | null;
  togglePhotoVisibility: (memberId: string, photoId: string) => void;
  updateMemberProfile: (memberId: string, updates: MemberProfileUpdate) => void;
  updateVerificationStatus: (
    memberId: string,
    status: VerificationStatus
  ) => void;
}

const MembersContext = createContext<MembersContextValue | null>(null);

export function MembersProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<MemberRecord[]>(INITIAL_MEMBERS);

  const toggleMemberSuspension = (memberId: string): AccountStatus | null => {
    let nextStatus: AccountStatus | null = null;
    setMembers((prev) =>
      prev.map((member) => {
        if (member.id !== memberId) return member;
        nextStatus =
          member.accountStatus === "Active" ? "Suspended" : "Active";
        return { ...member, accountStatus: nextStatus };
      })
    );
    return nextStatus;
  };

  const togglePhotoVisibility = (memberId: string, photoId: string) => {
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
  };

  const updateMemberProfile = (
    memberId: string,
    updates: MemberProfileUpdate
  ) => {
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
  };

  const updateVerificationStatus = (
    memberId: string,
    status: VerificationStatus
  ) => {
    setMembers((prev) =>
      prev.map((member) =>
        member.id === memberId
          ? { ...member, verificationStatus: status }
          : member
      )
    );
  };

  return (
    <MembersContext.Provider
      value={{
        members,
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