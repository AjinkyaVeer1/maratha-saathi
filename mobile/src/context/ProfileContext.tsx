import { createContext, type ReactNode, useContext, useState } from "react";
import {
  type Gender,
  getOppositeGender,
  normalizeGender,
} from "../utils/matching";

export interface MemberAddress {
  country: string;
  state: string;
  city: string;
  landmark: string;
  houseNo: string;
  postalCode: string;
}

export const EMPTY_ADDRESS: MemberAddress = {
  country: "",
  state: "",
  city: "",
  landmark: "",
  houseNo: "",
  postalCode: "",
};

interface ProfileContextValue {
  gender: Gender | null;
  targetMatchGender: Gender | null;
  updateGender: (next: string | null) => void;
  address: MemberAddress;
  updateAddress: (next: MemberAddress) => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [gender, setGender] = useState<Gender | null>(null);
  const [address, setAddress] = useState<MemberAddress>(EMPTY_ADDRESS);

  const updateGender = (next: string | null) => {
    setGender(normalizeGender(next));
  };

  const updateAddress = (next: MemberAddress) => {
    setAddress(next);
  };

  const targetMatchGender = getOppositeGender(gender);

  return (
    <ProfileContext.Provider
      value={{
        gender,
        targetMatchGender,
        updateGender,
        address,
        updateAddress,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error("useProfile must be used inside ProfileProvider");
  }
  return ctx;
}

export function formatShortLocation(address: MemberAddress): string {
  return [address.city, address.state, address.country]
    .filter((part) => part.trim().length > 0)
    .join(", ");
}