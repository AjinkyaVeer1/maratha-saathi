import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiClient, getApiErrorMessage } from "../api/client";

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
  totalUsesLimit: number | null;
  usesPerMember: number;
  startDate: string;
  endDate: string;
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
  loading: boolean;
  error: string | null;
  refreshCoupons: () => Promise<void>;
  createCoupon: (input: CouponInput) => Promise<CouponRecord | null>;
  updateCoupon: (id: string, input: CouponInput) => Promise<void>;
  toggleCouponStatus: (id: string, nextStatus: CouponStatus) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;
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
  if (discountType === "Flat") return `${formatInr(discountValue)} off`;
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
}) {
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
  const date = now.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const time = now
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
  return `${date}, ${time}`;
}

export function CouponsProvider({ children }: { children: ReactNode }) {
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<{
        coupons?: CouponRecord[];
        items?: CouponRecord[];
      }>("/admin/coupons");
      setCoupons(data.coupons ?? data.items ?? []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load coupons."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCoupons();
  }, [refreshCoupons]);

  const createCoupon = async (
    input: CouponInput
  ): Promise<CouponRecord | null> => {
    setError(null);
    const adminName = localStorage.getItem("ms_admin_name") || "Admin";
    try {
      const { data } = await apiClient.post<{
        coupon?: CouponRecord;
        id?: string;
      }>("/admin/coupons", input);
      const created: CouponRecord = data.coupon ?? {
        ...input,
        id:
          data.id ??
          `cpn-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 4)}`,
        used: 0,
        redemptions30d: 0,
        discountGiven: 0,
        revenueEarned: 0,
        createdBy: adminName,
        lastEditedLabel: formatNowEditedLabel(),
        redemptions: [],
      };
      setCoupons((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not create coupon."));
      return null;
    }
  };

  const updateCoupon = async (id: string, input: CouponInput) => {
    setError(null);
    const prev = coupons;
    setCoupons((cur) =>
      cur.map((item) =>
        item.id === id
          ? { ...item, ...input, lastEditedLabel: formatNowEditedLabel() }
          : item
      )
    );
    try {
      await apiClient.patch(`/admin/coupons/${id}`, input);
    } catch (err) {
      setCoupons(prev);
      setError(getApiErrorMessage(err, "Could not update coupon."));
    }
  };

  const toggleCouponStatus = async (id: string, nextStatus: CouponStatus) => {
    setError(null);
    const prev = coupons;
    setCoupons((cur) =>
      cur.map((item) =>
        item.id === id
          ? { ...item, status: nextStatus, lastEditedLabel: formatNowEditedLabel() }
          : item
      )
    );
    try {
      await apiClient.patch(`/admin/coupons/${id}/status`, {
        status: nextStatus,
      });
    } catch (err) {
      setCoupons(prev);
      setError(getApiErrorMessage(err, "Could not update coupon status."));
    }
  };

  const deleteCoupon = async (id: string) => {
    setError(null);
    const prev = coupons;
    setCoupons((cur) => cur.filter((item) => item.id !== id));
    try {
      await apiClient.delete(`/admin/coupons/${id}`);
    } catch (err) {
      setCoupons(prev);
      setError(getApiErrorMessage(err, "Could not delete coupon."));
    }
  };

  return (
    <CouponsContext.Provider
      value={{
        coupons,
        loading,
        error,
        refreshCoupons,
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
  if (!ctx) throw new Error("useCoupons must be used within CouponsProvider");
  return ctx;
}