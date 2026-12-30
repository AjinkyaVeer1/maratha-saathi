import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ADMIN_TOKEN_KEY, apiClient, getApiErrorMessage } from "../api/client";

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
  fetchCouponDetail: (id: string) => Promise<CouponRecord | null>;
  createCoupon: (input: CouponInput) => Promise<CouponRecord>;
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
    timeZone: "Asia/Kolkata",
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
    timeZone: "Asia/Kolkata",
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

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function toneFromIndex(i: number): CouponRedemptionRecord["avatarTone"] {
  const tones: CouponRedemptionRecord["avatarTone"][] = [
    "orange",
    "maroon",
    "amber",
    "brown",
  ];
  return tones[i % tones.length];
}

function formatDateLabel(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "";
  const d = new Date(raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
}

function normalizePlans(rawApplies: unknown): CouponPlan[] {
  if (!Array.isArray(rawApplies)) return ["Silver", "Gold"];
  const filtered: CouponPlan[] = [];
  for (const item of rawApplies) {
    if (item === "Silver" || item === "Gold") {
      filtered.push(item);
    }
  }
  return filtered.length > 0 ? filtered : ["Silver", "Gold"];
}

function mapBackendCoupon(
  raw: Record<string, unknown>,
  redemptionsRaw: Array<Record<string, unknown>> = []
): CouponRecord {
  const applies = normalizePlans(raw.appliesTo);
  const usedCount = Number(raw.used_count ?? 0) || 0;
  const maxDiscountPaise =
    typeof raw.max_discount_paise === "number" ? raw.max_discount_paise : null;
  const minPlanPricePaise = Number(raw.min_plan_price_paise ?? 0) || 0;

  const redemptions: CouponRedemptionRecord[] = redemptionsRaw.map((r, idx) => {
    const memberName = String(r.member_name ?? r.member_id ?? "Member");
    return {
      id: String(r.id ?? `rd-${idx}`),
      memberName,
      initials: initialsFromName(memberName),
      avatarTone: toneFromIndex(idx),
      plan: r.plan === "Gold" ? "Gold" : "Silver",
      paid: Math.round(Number(r.paid_paise ?? 0) / 100),
      discount: Math.round(Number(r.discount_paise ?? 0) / 100),
      dateLabel: formatDateLabel(r.created_at),
    };
  });

  const discountGiven = redemptions.reduce((sum, r) => sum + r.discount, 0);
  const revenueEarned = redemptions.reduce((sum, r) => sum + r.paid, 0);

  return {
    id: String(raw.id ?? ""),
    code: String(raw.code ?? ""),
    description: String(raw.description ?? ""),
    messageToMember: String(raw.message_to_member ?? raw.description ?? ""),
    discountType: raw.discount_type === "Flat" ? "Flat" : "Percentage",
    discountValue: Number(raw.discount_value ?? 0) || 0,
    maxDiscount: maxDiscountPaise !== null ? Math.round(maxDiscountPaise / 100) : null,
    minPlanPrice: Math.round(minPlanPricePaise / 100),
    appliesTo: applies,
    totalUsesLimit:
      typeof raw.total_uses_limit === "number" ? raw.total_uses_limit : null,
    usesPerMember: Number(raw.uses_per_member ?? 1) || 1,
    startDate: String(raw.start_date ?? ""),
    endDate: String(raw.end_date ?? ""),
    eligibility:
      raw.eligibility === "New members only" || raw.eligibility === "Free plan only"
        ? raw.eligibility
        : "All members",
    combinable: raw.combinable === 1 || raw.combinable === true,
    status:
      raw.status === "Scheduled" ||
      raw.status === "Expired" ||
      raw.status === "Draft"
        ? raw.status
        : "Active",
    used: usedCount,
    redemptions30d: redemptions.length,
    discountGiven,
    revenueEarned,
    createdBy: "Admin",
    lastEditedLabel: formatDateLabel(raw.updated_at),
    redemptions,
  };
}

function toBackendPayload(input: CouponInput) {
  return {
    code: input.code.trim().toUpperCase(),
    description: input.description.trim(),
    messageToMember: input.messageToMember.trim() || undefined,
    discountType: input.discountType,
    discountValue: input.discountValue,
    maxDiscountPaise:
      input.maxDiscount !== null && input.maxDiscount > 0
        ? Math.round(input.maxDiscount * 100)
        : null,
    minPlanPricePaise: Math.max(0, Math.round(input.minPlanPrice * 100)),
    appliesTo: input.appliesTo,
    totalUsesLimit: input.totalUsesLimit,
    usesPerMember: input.usesPerMember,
    startDate: input.startDate || null,
    endDate: input.endDate || null,
    eligibility: input.eligibility,
    combinable: input.combinable,
    status: input.status,
  };
}

export function CouponsProvider({ children }: { children: ReactNode }) {
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshCoupons = useCallback(async () => {
    if (!localStorage.getItem(ADMIN_TOKEN_KEY)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{ coupons: Array<Record<string, unknown>> }>(
        "/admin/coupons"
      );
      setCoupons((res.data.coupons ?? []).map((c) => mapBackendCoupon(c)));
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load coupons."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCoupons();
  }, [refreshCoupons]);

  const fetchCouponDetail = useCallback(async (id: string) => {
    try {
      const res = await apiClient.get<{
        coupon: Record<string, unknown>;
        redemptions?: Array<Record<string, unknown>>;
      }>(`/admin/coupons/${id}`);
      const mapped = mapBackendCoupon(res.data.coupon, res.data.redemptions ?? []);
      setCoupons((prev) => prev.map((c) => (c.id === id ? mapped : c)));
      return mapped;
    } catch {
      return null;
    }
  }, []);

  const createCoupon = async (input: CouponInput): Promise<CouponRecord> => {
    const res = await apiClient.post<{ id: string; code: string }>(
      "/admin/coupons",
      toBackendPayload(input)
    );
    await refreshCoupons();
    return (
      coupons.find((c) => c.id === res.data.id) ?? {
        ...input,
        id: res.data.id,
        used: 0,
        redemptions30d: 0,
        discountGiven: 0,
        revenueEarned: 0,
        createdBy: "Admin",
        lastEditedLabel: "Just now",
        redemptions: [],
      }
    );
  };

  const updateCoupon = async (id: string, input: CouponInput) => {
    await apiClient.put(`/admin/coupons/${id}`, toBackendPayload(input));
    await refreshCoupons();
  };

  const toggleCouponStatus = async (id: string, nextStatus: CouponStatus) => {
    await apiClient.patch(`/admin/coupons/${id}/status`, { status: nextStatus });
    setCoupons((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
  };

  const deleteCoupon = async (id: string) => {
    await apiClient.delete(`/admin/coupons/${id}`);
    setCoupons((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <CouponsContext.Provider
      value={{
        coupons,
        loading,
        error,
        refreshCoupons,
        fetchCouponDetail,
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