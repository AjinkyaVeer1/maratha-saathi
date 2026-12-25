import { createContext, type ReactNode, useContext, useState } from "react";

export type CouponPlan = "Silver" | "Gold";
export type CouponDiscountType = "Percentage" | "Flat";
export type CouponStatus = "Active" | "Scheduled" | "Expired" | "Draft";
export type CouponEligibility =
  | "All members"
  | "New members only"
  | "Free plan only";

export interface CouponRedemptionRecord {
  id: string;
  memberName: string;
  initials: string;
  avatarTone: "orange" | "maroon" | "amber" | "brown";
  plan: CouponPlan;
  paid: number;
  discount: number;
  dateLabel: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  messageToMember: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minPlanPrice: number;
  appliesTo: CouponPlan[];
  totalUsesLimit: number | null; // null = unlimited
  usesPerMember: number;
  startDate: string; // YYYY-MM-DD or ""
  endDate: string; // YYYY-MM-DD or ""
  eligibility: CouponEligibility;
  combinable: boolean;
  status: CouponStatus;
  used: number;
  redemptions30d: number;
  discountGiven: number;
  revenueEarned: number;
  createdBy: string;
  lastEditedLabel: string;
  redemptions: CouponRedemptionRecord[];
}

export type CouponInput = Omit<
  CouponRecord,
  | "id"
  | "used"
  | "redemptions30d"
  | "discountGiven"
  | "revenueEarned"
  | "createdBy"
  | "lastEditedLabel"
  | "redemptions"
>;

interface CouponsContextValue {
  coupons: CouponRecord[];
  createCoupon: (input: CouponInput) => CouponRecord;
  updateCoupon: (id: string, input: CouponInput) => void;
  toggleCouponStatus: (id: string, nextStatus: CouponStatus) => void;
  deleteCoupon: (id: string) => void;
}

const CouponsContext = createContext<CouponsContextValue | null>(null);

export const PLAN_PRICES: Record<CouponPlan, number> = {
  Silver: 990,
  Gold: 1490,
};

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatCompactInr(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  }
  return formatInr(amount);
}

export function formatCouponDateShort(isoDate: string): string {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatCouponValidity(
  startDate: string,
  endDate: string,
  status: CouponStatus
): string {
  if (!startDate && !endDate) {
    return status === "Draft" ? "Not set" : "No end date";
  }
  if (startDate && !endDate) return "No end date";
  if (!startDate && endDate) return `Until ${formatCouponDateShort(endDate)}`;

  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startDate} to ${endDate}`;
  }

  const startLabel = start.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(start.getFullYear() !== end.getFullYear() ? { year: "numeric" } : {}),
  });
  return `${startLabel} to ${formatCouponDateShort(endDate)}`;
}

export function formatCouponDiscountSummary(
  discountType: CouponDiscountType,
  discountValue: number,
  maxDiscount: number | null
): string {
  if (discountType === "Flat") {
    return `${formatInr(discountValue)} off`;
  }
  if (maxDiscount !== null && maxDiscount > 0) {
    return `${discountValue}% off, up to ${formatInr(maxDiscount)}`;
  }
  return `${discountValue}% off`;
}

export function computePlanPreview(params: {
  planPrice: number;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minPlanPrice: number;
}): {
  eligible: boolean;
  discount: number;
  finalPrice: number;
  capped: boolean;
} {
  const safeVal = Number.isFinite(params.discountValue)
    ? Math.max(0, params.discountValue)
    : 0;
  const safeMin = Number.isFinite(params.minPlanPrice)
    ? Math.max(0, params.minPlanPrice)
    : 0;

  if (params.planPrice < safeMin) {
    return {
      eligible: false,
      discount: 0,
      finalPrice: params.planPrice,
      capped: false,
    };
  }

  if (params.discountType === "Percentage") {
    const pct = Math.min(100, safeVal);
    const rawDiscount = Math.round((params.planPrice * pct) / 100);
    const hasCap =
      params.maxDiscount !== null &&
      Number.isFinite(params.maxDiscount) &&
      params.maxDiscount > 0;
    const capped = hasCap && rawDiscount > (params.maxDiscount as number);
    const applied = Math.min(
      capped ? (params.maxDiscount as number) : rawDiscount,
      params.planPrice
    );
    return {
      eligible: true,
      discount: applied,
      finalPrice: Math.max(0, params.planPrice - applied),
      capped,
    };
  }

  const applied = Math.min(Math.round(safeVal), params.planPrice);
  return {
    eligible: true,
    discount: applied,
    finalPrice: Math.max(0, params.planPrice - applied),
    capped: false,
  };
}

function formatNowEditedLabel(): string {
  const now = new Date();
  const date = now.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
  const time = now
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
  return `${date}, ${time}`;
}

function buildInitialCoupons(): CouponRecord[] {
  return [
    {
      id: "cpn-diwali20",
      code: "DIWALI20",
      description: "Diwali offer",
      messageToMember: "Diwali offer applied. You save 20% on your plan.",
      discountType: "Percentage",
      discountValue: 20,
      maxDiscount: 300,
      minPlanPrice: 990,
      appliesTo: ["Silver", "Gold"],
      totalUsesLimit: 500,
      usesPerMember: 1,
      startDate: "2026-12-01",
      endDate: "2027-01-05",
      eligibility: "All members",
      combinable: false,
      status: "Active",
      used: 268,
      redemptions30d: 148,
      discountGiven: 51400,
      revenueEarned: 218600,
      createdBy: "Finance 1",
      lastEditedLabel: "1 Dec, 9:30 AM",
      redemptions: [
        {
          id: "rd-1",
          memberName: "Aishwarya B.",
          initials: "AB",
          avatarTone: "orange",
          plan: "Silver",
          paid: 792,
          discount: 198,
          dateLabel: "22 Dec, 8:20 PM",
        },
        {
          id: "rd-2",
          memberName: "Priyanka P.",
          initials: "PP",
          avatarTone: "maroon",
          plan: "Gold",
          paid: 1192,
          discount: 298,
          dateLabel: "22 Dec, 5:02 PM",
        },
        {
          id: "rd-3",
          memberName: "Shruti D.",
          initials: "SD",
          avatarTone: "amber",
          plan: "Silver",
          paid: 792,
          discount: 198,
          dateLabel: "21 Dec, 11:47 AM",
        },
        {
          id: "rd-4",
          memberName: "Rohan J.",
          initials: "RJ",
          avatarTone: "brown",
          plan: "Gold",
          paid: 1192,
          discount: 298,
          dateLabel: "20 Dec, 9:15 PM",
        },
      ],
    },
    {
      id: "cpn-welcome100",
      code: "WELCOME100",
      description: "New member welcome",
      messageToMember: "Welcome offer applied. ₹100 off your Silver plan.",
      discountType: "Flat",
      discountValue: 100,
      maxDiscount: null,
      minPlanPrice: 990,
      appliesTo: ["Silver"],
      totalUsesLimit: null,
      usesPerMember: 1,
      startDate: "",
      endDate: "",
      eligibility: "New members only",
      combinable: false,
      status: "Active",
      used: 1420,
      redemptions30d: 84,
      discountGiven: 8400,
      revenueEarned: 74760,
      createdBy: "Tanmay K.",
      lastEditedLabel: "10 Nov, 2:00 PM",
      redemptions: [
        {
          id: "rd-5",
          memberName: "Snehal K.",
          initials: "SK",
          avatarTone: "orange",
          plan: "Silver",
          paid: 890,
          discount: 100,
          dateLabel: "24 Dec, 4:10 PM",
        },
        {
          id: "rd-6",
          memberName: "Omkar S.",
          initials: "OS",
          avatarTone: "amber",
          plan: "Silver",
          paid: 890,
          discount: 100,
          dateLabel: "23 Dec, 1:05 PM",
        },
      ],
    },
    {
      id: "cpn-renew15",
      code: "RENEW15",
      description: "Renewal reminder offer",
      messageToMember: "Renewal offer applied. You save 15% today.",
      discountType: "Percentage",
      discountValue: 15,
      maxDiscount: null,
      minPlanPrice: 990,
      appliesTo: ["Silver", "Gold"],
      totalUsesLimit: 300,
      usesPerMember: 1,
      startDate: "2026-11-01",
      endDate: "2026-12-30",
      eligibility: "All members",
      combinable: false,
      status: "Active",
      used: 96,
      redemptions30d: 32,
      discountGiven: 5880,
      revenueEarned: 33320,
      createdBy: "Finance 1",
      lastEditedLabel: "14 Dec, 11:10 AM",
      redemptions: [
        {
          id: "rd-7",
          memberName: "Nikhil M.",
          initials: "NM",
          avatarTone: "maroon",
          plan: "Gold",
          paid: 1266,
          discount: 224,
          dateLabel: "24 Dec, 10:30 AM",
        },
      ],
    },
    {
      id: "cpn-gold500",
      code: "GOLD500",
      description: "Upgrade to Gold",
      messageToMember: "Gold upgrade discount applied. You save ₹500.",
      discountType: "Flat",
      discountValue: 500,
      maxDiscount: null,
      minPlanPrice: 1490,
      appliesTo: ["Gold"],
      totalUsesLimit: 200,
      usesPerMember: 1,
      startDate: "2026-12-10",
      endDate: "2027-01-10",
      eligibility: "Free plan only",
      combinable: false,
      status: "Active",
      used: 41,
      redemptions30d: 18,
      discountGiven: 9000,
      revenueEarned: 17820,
      createdBy: "Finance 1",
      lastEditedLabel: "10 Dec, 10:00 AM",
      redemptions: [],
    },
    {
      id: "cpn-friend10",
      code: "FRIEND10",
      description: "Referral reward",
      messageToMember: "Referral code applied. Enjoy 10% off your plan.",
      discountType: "Percentage",
      discountValue: 10,
      maxDiscount: null,
      minPlanPrice: 990,
      appliesTo: ["Silver", "Gold"],
      totalUsesLimit: null,
      usesPerMember: 3,
      startDate: "",
      endDate: "",
      eligibility: "All members",
      combinable: false,
      status: "Active",
      used: 63,
      redemptions30d: 24,
      discountGiven: 2980,
      revenueEarned: 26820,
      createdBy: "Tanmay K.",
      lastEditedLabel: "5 Nov, 3:40 PM",
      redemptions: [],
    },
    {
      id: "cpn-newyear25",
      code: "NEWYEAR25",
      description: "New Year sale",
      messageToMember: "New Year offer applied. Save 25% up to ₹400.",
      discountType: "Percentage",
      discountValue: 25,
      maxDiscount: 400,
      minPlanPrice: 990,
      appliesTo: ["Silver", "Gold"],
      totalUsesLimit: 1000,
      usesPerMember: 1,
      startDate: "2027-01-01",
      endDate: "2027-01-07",
      eligibility: "All members",
      combinable: false,
      status: "Scheduled",
      used: 0,
      redemptions30d: 0,
      discountGiven: 0,
      revenueEarned: 0,
      createdBy: "Tanmay K.",
      lastEditedLabel: "20 Dec, 6:15 PM",
      redemptions: [],
    },
    {
      id: "cpn-summer25",
      code: "SUMMER25",
      description: "Summer sale",
      messageToMember: "Summer offer applied. You save 25% on Silver.",
      discountType: "Percentage",
      discountValue: 25,
      maxDiscount: null,
      minPlanPrice: 990,
      appliesTo: ["Silver"],
      totalUsesLimit: 500,
      usesPerMember: 1,
      startDate: "2026-05-01",
      endDate: "2026-05-31",
      eligibility: "All members",
      combinable: false,
      status: "Expired",
      used: 500,
      redemptions30d: 0,
      discountGiven: 0,
      revenueEarned: 0,
      createdBy: "Finance 1",
      lastEditedLabel: "31 May, 11:59 PM",
      redemptions: [],
    },
    {
      id: "cpn-earlybird",
      code: "EARLYBIRD",
      description: "Launch offer",
      messageToMember: "Launch discount applied. You save ₹200 on Gold.",
      discountType: "Flat",
      discountValue: 200,
      maxDiscount: null,
      minPlanPrice: 1490,
      appliesTo: ["Gold"],
      totalUsesLimit: 150,
      usesPerMember: 1,
      startDate: "2026-06-01",
      endDate: "2026-06-30",
      eligibility: "New members only",
      combinable: false,
      status: "Expired",
      used: 150,
      redemptions30d: 0,
      discountGiven: 0,
      revenueEarned: 0,
      createdBy: "Tanmay K.",
      lastEditedLabel: "30 Jun, 11:59 PM",
      redemptions: [],
    },
    {
      id: "cpn-sampark50",
      code: "SAMPARK50",
      description: "Community partner offer",
      messageToMember: "Partner code applied. ₹50 off your Silver plan.",
      discountType: "Flat",
      discountValue: 50,
      maxDiscount: null,
      minPlanPrice: 990,
      appliesTo: ["Silver"],
      totalUsesLimit: 100,
      usesPerMember: 1,
      startDate: "",
      endDate: "",
      eligibility: "Free plan only",
      combinable: false,
      status: "Draft",
      used: 0,
      redemptions30d: 0,
      discountGiven: 0,
      revenueEarned: 0,
      createdBy: "Poorva P.",
      lastEditedLabel: "18 Dec, 12:20 PM",
      redemptions: [],
    },
  ];
}

export function CouponsProvider({ children }: { children: ReactNode }) {
  const [coupons, setCoupons] = useState<CouponRecord[]>(() =>
    buildInitialCoupons()
  );

  const createCoupon = (input: CouponInput): CouponRecord => {
    const record: CouponRecord = {
      ...input,
      id: `cpn-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 4)}`,
      used: 0,
      redemptions30d: 0,
      discountGiven: 0,
      revenueEarned: 0,
      createdBy: "Tanmay K.",
      lastEditedLabel: formatNowEditedLabel(),
      redemptions: [],
    };
    setCoupons((prev) => [record, ...prev]);
    return record;
  };

  const updateCoupon = (id: string, input: CouponInput) => {
    setCoupons((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...input,
              lastEditedLabel: formatNowEditedLabel(),
            }
          : item
      )
    );
  };

  const toggleCouponStatus = (id: string, nextStatus: CouponStatus) => {
    setCoupons((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: nextStatus,
              lastEditedLabel: formatNowEditedLabel(),
            }
          : item
      )
    );
  };

  const deleteCoupon = (id: string) => {
    setCoupons((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <CouponsContext.Provider
      value={{
        coupons,
        createCoupon,
        updateCoupon,
        toggleCouponStatus,
        deleteCoupon,
      }}
    >
      {children}
    </CouponsContext.Provider>
  );
}

export function useCoupons() {
  const ctx = useContext(CouponsContext);
  if (!ctx) {
    throw new Error("useCoupons must be used within CouponsProvider");
  }
  return ctx;
}