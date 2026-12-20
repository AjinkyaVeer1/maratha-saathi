import { createContext, type ReactNode, useContext, useState } from "react";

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
  address: MemberAddress;
  updateAddress: (next: MemberAddress) => void;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<MemberAddress>(EMPTY_ADDRESS);

  const updateAddress = (next: MemberAddress) => {
    setAddress(next);
    // TODO: once backend is ready, also persist to your API:
    // apiClient.put("/profile/address", {
    //   country: next.country,
    //   state: next.state,
    //   city: next.city,
    //   landmark: next.landmark,
    //   houseFlatNo: next.houseNo,
    //   pincode: next.postalCode,
    // });
  };

  return (
    <ProfileContext.Provider value={{ address, updateAddress }}>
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