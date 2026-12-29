import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../types/env";
import {
  logActivity,
  pushMemberNotification,
  safeJsonParse,
} from "../utils/helpers";

const validateCouponSchema = z.object({
  code: z.string().min(1).max(30),
  plan: z.enum(["Silver", "Gold"]),
});

const localCheckoutSchema = z.object({
  plan: z.enum(["Silver", "Gold"]),
  couponCode: z.string().max(30).optional(),
});

interface CouponRow {
  id: string;
  code: string;
  description: string;
  message_to_member: string | null;
  discount_type: "Percentage" | "Flat";
  discount_value: number;
  max_discount_paise: number | null;
  min_plan_price_paise: number;
  applies_to_json: string;
  total_uses_limit: number | null;
  uses_per_member: number;
  start_date: string | null;
  end_date: string | null;
  eligibility: string;
  status: string;
  used_count: number;
}

async function evaluateCoupon(
  db: D1Database,
  codeInput: string,
  plan: "Silver" | "Gold",
  planPricePaise: number,
  memberId: string
): Promise<
  | { ok: true; coupon: CouponRow; discountPaise: number; finalPaise: number }
  | { ok: false; error: string }
> {
  const code = codeInput.trim().toUpperCase();
  const coupon = await db
    .prepare(`SELECT * FROM coupons WHERE code = ?`)
    .bind(code)
    .first<CouponRow>();

  if (!coupon || coupon.status !== "Active") {
    return { ok: false, error: "Invalid or inactive coupon code" };
  }

  const today = new Date().toISOString().slice(0, 10);
  if (coupon.start_date && coupon.start_date > today) {
    return { ok: false, error: "This coupon is not active yet" };
  }
  if (coupon.end_date && coupon.end_date < today) {
    return { ok: false, error: "This coupon has expired" };
  }

  const appliesTo = safeJsonParse<string[]>(coupon.applies_to_json, []);
  if (!appliesTo.includes(plan)) {
    return { ok: false, error: `Coupon ${code} is not valid for ${plan}` };
  }
  if (planPricePaise < coupon.min_plan_price_paise) {
    return { ok: false, error: "Plan price is below the minimum required for this coupon" };
  }
  if (coupon.total_uses_limit !== null && coupon.used_count >= coupon.total_uses_limit) {
    return { ok: false, error: "Coupon usage limit has been reached" };
  }

  const memberUses = await db
    .prepare(`SELECT COUNT(*) as total FROM coupon_redemptions WHERE coupon_id = ? AND member_id = ?`)
    .bind(coupon.id, memberId)
    .first<{ total: number }>();

  if ((memberUses?.total ?? 0) >= coupon.uses_per_member) {
    return { ok: false, error: "You have already used this coupon" };
  }

  if (coupon.eligibility === "Free plan only") {
    const m = await db
      .prepare(`SELECT plan FROM members WHERE id = ?`)
      .bind(memberId)
      .first<{ plan: string }>();
    if (m?.plan !== "Free") {
      return { ok: false, error: "This coupon is only for Free plan members" };
    }
  } else if (coupon.eligibility === "New members only") {
    const prior = await db
      .prepare(`SELECT COUNT(*) as total FROM payments WHERE member_id = ? AND status = 'Paid'`)
      .bind(memberId)
      .first<{ total: number }>();
    if ((prior?.total ?? 0) > 0) {
      return { ok: false, error: "This coupon is only for first-time buyers" };
    }
  }

  let discountPaise =
    coupon.discount_type === "Percentage"
      ? Math.round((planPricePaise * Math.min(100, coupon.discount_value)) / 100)
      : Math.round(coupon.discount_value * 100);

  if (
    coupon.discount_type === "Percentage" &&
    coupon.max_discount_paise !== null &&
    coupon.max_discount_paise > 0
  ) {
    discountPaise = Math.min(discountPaise, coupon.max_discount_paise);
  }
  discountPaise = Math.min(discountPaise, planPricePaise);

  return {
    ok: true,
    coupon,
    discountPaise,
    finalPaise: Math.max(0, planPricePaise - discountPaise),
  };
}

const paymentsRoutes = new Hono<AppEnv>();

paymentsRoutes.get("/plans", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, code, name, price_paise, duration_days, features_json
     FROM plans WHERE is_active = 1 ORDER BY sort_order ASC`
  ).all<{
    id: string;
    code: string;
    name: string;
    price_paise: number;
    duration_days: number;
    features_json: string;
  }>();

  return c.json({
    plans: results.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      pricePaise: p.price_paise,
      priceInr: Math.round(p.price_paise / 100),
      durationDays: p.duration_days,
      features: safeJsonParse<string[]>(p.features_json, []),
    })),
  });
});

paymentsRoutes.post("/coupons/validate", async (c) => {
  const parsed = validateCouponSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid code or plan" }, 400);

  const planRow = await c.env.DB.prepare(
    `SELECT price_paise FROM plans WHERE code = ? AND is_active = 1`
  )
    .bind(parsed.data.plan)
    .first<{ price_paise: number }>();
  if (!planRow) return c.json({ error: "Plan not found" }, 404);

  const result = await evaluateCoupon(
    c.env.DB,
    parsed.data.code,
    parsed.data.plan,
    planRow.price_paise,
    c.get("userId")
  );
  if (!result.ok) return c.json({ error: result.error }, 400);

  return c.json({
    code: result.coupon.code,
    message: result.coupon.message_to_member ?? result.coupon.description,
    planPricePaise: planRow.price_paise,
    discountPaise: result.discountPaise,
    finalPaise: result.finalPaise,
  });
});

paymentsRoutes.post("/checkout/local", async (c) => {
  if (c.env.ENVIRONMENT !== "development") {
    return c.json({ error: "Local mock checkout is disabled outside development" }, 403);
  }

  const userId = c.get("userId");
  const parsed = localCheckoutSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid checkout request" }, 400);

  const planRow = await c.env.DB.prepare(
    `SELECT code, price_paise, duration_days FROM plans WHERE code = ? AND is_active = 1`
  )
    .bind(parsed.data.plan)
    .first<{ code: "Silver" | "Gold"; price_paise: number; duration_days: number }>();

  if (!planRow) return c.json({ error: "Plan not found" }, 404);

  let discountPaise = 0;
  let finalPaise = planRow.price_paise;
  let appliedCoupon: CouponRow | null = null;

  if (parsed.data.couponCode?.trim()) {
    const check = await evaluateCoupon(
      c.env.DB,
      parsed.data.couponCode,
      planRow.code,
      planRow.price_paise,
      userId
    );
    if (!check.ok) return c.json({ error: check.error }, 400);
    appliedCoupon = check.coupon;
    discountPaise = check.discountPaise;
    finalPaise = check.finalPaise;
  }

  const startedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + planRow.duration_days * 86_400_000).toISOString();
  const subId = `SUB-${crypto.randomUUID().slice(0, 8)}`;
  const payId = `PAY-${crypto.randomUUID().slice(0, 8)}`;
  const gstPaise = Math.round(finalPaise - finalPaise / 1.18);

  const stmts = [
    c.env.DB.prepare(
      `INSERT INTO subscriptions (id, member_id, plan, status, started_at, expires_at)
       VALUES (?, ?, ?, 'Active', ?, ?)`
    ).bind(subId, userId, planRow.code, startedAt, expiresAt),
    c.env.DB.prepare(
      `INSERT INTO payments (id, member_id, subscription_id, coupon_code, amount_paise, discount_paise, gst_paise, gateway_ref, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Paid')`
    ).bind(payId, userId, subId, appliedCoupon?.code ?? null, finalPaise, discountPaise, gstPaise, `LOCAL-${Date.now()}`),
    c.env.DB.prepare(`UPDATE members SET plan = ?, updated_at = datetime('now') WHERE id = ?`).bind(
      planRow.code,
      userId
    ),
  ];

  if (appliedCoupon) {
    stmts.push(
      c.env.DB.prepare(
        `INSERT INTO coupon_redemptions (id, coupon_id, coupon_code, member_id, payment_id, plan, paid_paise, discount_paise)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(crypto.randomUUID(), appliedCoupon.id, appliedCoupon.code, userId, payId, planRow.code, finalPaise, discountPaise),
      c.env.DB.prepare(`UPDATE coupons SET used_count = used_count + 1, updated_at = datetime('now') WHERE id = ?`).bind(
        appliedCoupon.id
      )
    );
  }

  await c.env.DB.batch(stmts);
  await pushMemberNotification(c.env.DB, {
    memberId: userId,
    title: `${planRow.code} Plan Active`,
    body: `Welcome to ${planRow.code}. Your membership is active until ${expiresAt.slice(0, 10)}.`,
    targetScreen: "Upgrade Plan",
  });
  await logActivity(c.env.DB, {
    actorName: userId,
    actorId: userId,
    actionText: `Upgraded to ${planRow.code} (₹${Math.round(finalPaise / 100)})`,
    tone: "green",
  });

  return c.json({ paymentId: payId, subscriptionId: subId, plan: planRow.code, paidPaise: finalPaise, expiresAt }, 201);
});

paymentsRoutes.get("/history", async (c) => {
  const userId = c.get("userId");
  const { results: payments } = await c.env.DB.prepare(
    `SELECT * FROM payments WHERE member_id = ? ORDER BY created_at DESC LIMIT 50`
  )
    .bind(userId)
    .all();

  const subscription = await c.env.DB.prepare(
    `SELECT * FROM subscriptions WHERE member_id = ? AND status = 'Active'
     ORDER BY expires_at DESC LIMIT 1`
  )
    .bind(userId)
    .first();

  return c.json({ activeSubscription: subscription, payments });
});

export { paymentsRoutes };