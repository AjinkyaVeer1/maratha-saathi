import { Hono } from "hono";
import { sign } from "hono/jwt";
import { z } from "zod";
import { requireAuth } from "../middlewares/auth";
import type { AppEnv, AppRole } from "../types/env";
import {
  generateDailyMemberId,
  generateOtp6,
  normalizeMobile,
  nowIstSql,
  safeJsonParse,
  sha256Hex,
} from "../utils/helpers";
import { verifyPassword } from "../utils/password";

const adminLoginSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

const sendOtpSchema = z.object({
  mobile: z.string().min(10).max(15),
});

const verifyOtpSchema = z.object({
  mobile: z.string().min(10).max(15),
  otp: z.string().regex(/^\d{6}$/, "Enter a 6-digit OTP"),
});

interface TeamMemberRow {
  id: string;
  name: string;
  email: string;
  mobile: string;
  password_hash: string;
  role: AppRole;
  permissions_json: string;
  status: string;
}

const ADMIN_TTL_SEC = 60 * 60 * 24;
const MEMBER_TTL_SEC = 60 * 60 * 24 * 30;
const OTP_TTL_MS = 5 * 60 * 1000;

const authRoutes = new Hono<AppEnv>();

authRoutes.post("/admin/login", async (c) => {
  const parsed = adminLoginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Enter a valid email and password" }, 400);
  }

  const email = parsed.data.email.trim().toLowerCase();
  const row = await c.env.DB.prepare(
    `SELECT id, name, email, mobile, password_hash, role, permissions_json, status
     FROM team_members WHERE email = ?`
  )
    .bind(email)
    .first<TeamMemberRow>();

  if (!row || row.status !== "Active") {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  const valid = await verifyPassword(parsed.data.password, row.password_hash);
  if (!valid) {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  await c.env.DB.prepare(`UPDATE team_members SET last_active_at = datetime('now') WHERE id = ?`)
    .bind(row.id)
    .run();

  const nowSec = Math.floor(Date.now() / 1000);
  const token = await sign(
    { sub: row.id, role: row.role, iat: nowSec, exp: nowSec + ADMIN_TTL_SEC },
    c.env.JWT_SECRET,
    "HS256"
  );

  return c.json({
    token,
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      mobile: row.mobile,
      role: row.role,
      permissions: safeJsonParse<Record<string, string>>(row.permissions_json, {}),
    },
  });
});

authRoutes.post("/otp/send", async (c) => {
  const parsed = sendOtpSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Invalid mobile number" }, 400);
  }

  const mobile = normalizeMobile(parsed.data.mobile);
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return c.json({ error: "Enter a valid 10-digit Indian mobile number" }, 400);
  }

  const recent = await c.env.DB.prepare(
    `SELECT COUNT(*) AS cnt FROM otp_codes
     WHERE mobile = ? AND created_at >= datetime('now', '-10 minutes')`
  )
    .bind(mobile)
    .first<{ cnt: number }>();

  if ((recent?.cnt ?? 0) >= 3) {
    return c.json(
      { error: "Too many OTP requests. Please wait 10 minutes before trying again." },
      429
    );
  }

  const otp = generateOtp6();
  const codeHash = await sha256Hex(`${mobile}:${otp}:${c.env.JWT_SECRET}`);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  await c.env.DB.prepare(
    `INSERT INTO otp_codes (id, mobile, code_hash, expires_at) VALUES (?, ?, ?, ?)`
  )
    .bind(crypto.randomUUID(), mobile, codeHash, expiresAt)
    .run();

  if (c.env.ENVIRONMENT === "development") {
    console.log(`[DEV OTP] ${mobile}: ${otp}`);
    return c.json({ sent: true, expiresInSeconds: 300, devOtp: otp });
  }

  // Plug in MSG91 / Fast2SMS / Twilio API call here for production
  return c.json({ sent: true, expiresInSeconds: 300 });
});

authRoutes.post("/otp/verify", async (c) => {
  const parsed = verifyOtpSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Enter a valid mobile number and 6-digit OTP" }, 400);
  }

  const mobile = normalizeMobile(parsed.data.mobile);
  const record = await c.env.DB.prepare(
    `SELECT id, code_hash, expires_at, attempts, consumed_at
     FROM otp_codes
     WHERE mobile = ? AND consumed_at IS NULL
     ORDER BY created_at DESC LIMIT 1`
  )
    .bind(mobile)
    .first<{
      id: string;
      code_hash: string;
      expires_at: string;
      attempts: number;
      consumed_at: string | null;
    }>();

  if (!record || record.attempts >= 5 || Date.parse(record.expires_at) < Date.now()) {
    return c.json({ error: "OTP expired or invalid. Please request a new one." }, 401);
  }

  const expectedHash = await sha256Hex(`${mobile}:${parsed.data.otp}:${c.env.JWT_SECRET}`);
  if (expectedHash !== record.code_hash) {
    await c.env.DB.prepare(`UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?`)
      .bind(record.id)
      .run();
    return c.json({ error: "Incorrect OTP" }, 401);
  }

  await c.env.DB.prepare(`UPDATE otp_codes SET consumed_at = datetime('now') WHERE id = ?`)
    .bind(record.id)
    .run();

  let member = await c.env.DB.prepare(
    `SELECT id, name, mobile, plan, verification_status, account_status, onboarding_completed, is_deleted
     FROM members WHERE mobile = ?`
  )
    .bind(mobile)
    .first<{
      id: string;
      name: string;
      mobile: string;
      plan: string;
      verification_status: string;
      account_status: string;
      onboarding_completed: number | null;
      is_deleted: number | null;
    }>();

  let isNewUser = false;
  if (!member) {
    isNewUser = true;
    const istNow = nowIstSql();
    let memberId = "";
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = await generateDailyMemberId(c.env.DB);
      try {
        await c.env.DB.prepare(
          `INSERT INTO members (id, mobile, name, gender, onboarding_completed, created_at, updated_at, last_seen_at)
           VALUES (?, ?, ?, 'Male', 0, ?, ?, ?)`
        )
          .bind(candidate, mobile, "", istNow, istNow, istNow)
          .run();
        memberId = candidate;
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("UNIQUE") || msg.includes("constraint")) {
          continue;
        }
        throw err;
      }
    }

    if (!memberId) {
      return c.json({ error: "Could not allocate a member ID. Please try again." }, 500);
    }

    member = {
      id: memberId,
      name: "",
      mobile,
      plan: "Free",
      verification_status: "Not Submitted",
      account_status: "Active",
      onboarding_completed: 0,
      is_deleted: 0,
    };
  } else {
    if (member.is_deleted === 1 || member.account_status === "Suspended") {
      return c.json({ error: "Account is suspended or deleted. Contact support." }, 403);
    }
    await c.env.DB.prepare(`UPDATE members SET last_seen_at = ? WHERE id = ?`)
      .bind(nowIstSql(), member.id)
      .run();
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const token = await sign(
    { sub: member.id, role: "member", iat: nowSec, exp: nowSec + MEMBER_TTL_SEC },
    c.env.JWT_SECRET,
    "HS256"
  );

  return c.json({
    token,
    isNewUser,
    user: {
      id: member.id,
      name: member.name,
      mobile: member.mobile,
      plan: member.plan,
      verificationStatus: member.verification_status,
      onboardingCompleted: member.onboarding_completed === 1,
    },
  });
});

authRoutes.get("/me", requireAuth, async (c) => {
  const userId = c.get("userId");
  const role = c.get("role");

  if (role === "member") {
    const member = await c.env.DB.prepare(
      `SELECT id, name, email, mobile, gender, plan, verification_status, account_status, onboarding_completed
       FROM members WHERE id = ?`
    )
      .bind(userId)
      .first();
    if (!member) return c.json({ error: "Member not found" }, 404);
    return c.json({ role, user: member });
  }

  const admin = await c.env.DB.prepare(
    `SELECT id, name, email, mobile, role, permissions_json, status, last_active_at
     FROM team_members WHERE id = ?`
  )
    .bind(userId)
    .first<Omit<TeamMemberRow, "password_hash"> & { last_active_at: string | null }>();

  if (!admin) return c.json({ error: "Account not found" }, 404);

  return c.json({
    role,
    user: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      mobile: admin.mobile,
      role: admin.role,
      status: admin.status,
      lastActiveAt: admin.last_active_at,
      permissions: safeJsonParse<Record<string, string>>(admin.permissions_json, {}),
    },
  });
});

export { authRoutes };