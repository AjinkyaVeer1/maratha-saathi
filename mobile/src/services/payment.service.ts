import { mobileRequest } from "./api";

export const paymentService = {
  getPlans: () =>
    mobileRequest<{
      plans: Array<{
        id: string;
        code: "Free" | "Silver" | "Gold";
        name: string;
        pricePaise: number;
        priceInr: number;
        durationDays: number;
        features: string[];
      }>;
    }>("/payments/plans"),

  validateCoupon: (code: string, plan: "Silver" | "Gold") =>
    mobileRequest<{
      code: string;
      message: string;
      planPricePaise: number;
      discountPaise: number;
      finalPaise: number;
    }>("/payments/coupons/validate", {
      method: "POST",
      body: { code, plan },
    }),

  checkoutLocal: (plan: "Silver" | "Gold", couponCode?: string) =>
    mobileRequest<{
      paymentId: string;
      subscriptionId: string;
      plan: "Silver" | "Gold";
      paidPaise: number;
      expiresAt: string;
    }>("/payments/checkout/local", {
      method: "POST",
      body: { plan, couponCode },
    }),

  getHistory: () =>
    mobileRequest<{
      activeSubscription: Record<string, unknown> | null;
      payments: Array<Record<string, unknown>>;
    }>("/payments/history"),
};