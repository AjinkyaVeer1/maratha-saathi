import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../types/env";
import { logActivity, safeJsonParse } from "../utils/helpers";

const profileUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.email().optional(),
  gender: z.enum(["Male", "Female"]).optional(),
  age: z.number().int().min(18).max(90).optional(),
  dob: z.string().max(20).optional(),
  city: z.string().max(80).optional(),
  subCaste: z.string().max(80).optional(),
  caste: z.string().max(80).optional(),
  religion: z.string().max(80).optional(),
  motherTongue: z.string().max(80).optional(),
  maritalStatus: z.string().max(40).optional(),
  heightCm: z.number().int().min(120).max(230).optional(),
  education: z.string().max(120).optional(),
  profession: z.string().max(120).optional(),
  incomeRange: z.string().max(80).optional(),
  diet: z.string().max(40).optional(),
  smoke: z.string().max(40).optional(),
  drink: z.string().max(40).optional(),
  about: z.string().max(1000).optional(),
  profileFor: z.string().max(40).optional(),
  familyRelation: z.string().max(40).nullable().optional(),
  address: z.record(z.string(), z.unknown()).optional(),
  family: z.record(z.string(), z.unknown()).optional(),
  onboardingCompleted: z.boolean().optional(),
});

const jsonSettingsSchema = z.record(z.string(), z.unknown());

const kycSubmitSchema = z.object({
  documentType: z.enum(["PAN", "Aadhaar", "Passport", "Driving License"]).default("PAN"),
});

const acceptPolicySchema = z.object({
  contentPageId: z.string().min(1),
  version: z.string().min(1),
});

const deleteRequestSchema = z.object({
  reason: z.string().max(500).optional(),
});

const profileRoutes = new Hono<AppEnv>();

profileRoutes.get("/me", async (c) => {
  const userId = c.get("userId");
  const member = await c.env.DB.prepare(
    `SELECT * FROM members WHERE id = ? AND COALESCE(is_deleted, 0) = 0`
  )
    .bind(userId)
    .first<Record<string, unknown>>();

  if (!member) return c.json({ error: "Member not found" }, 404);

  const { results: media } = await c.env.DB.prepare(
    `SELECT id, kind, sort_order, is_visible, content_type, created_at
     FROM member_media WHERE member_id = ? ORDER BY kind ASC, sort_order ASC`
  )
    .bind(userId)
    .all();

  const { results: pendingPolicies } = await c.env.DB.prepare(
    `SELECT p.id, p.title, p.slug, p.version
     FROM content_pages p
     LEFT JOIN policy_acceptances pa
       ON pa.member_id = ? AND pa.content_page_id = p.id AND pa.version = p.version
     WHERE p.status = 'Live' AND p.ask_reaccept = 1 AND pa.member_id IS NULL`
  )
    .bind(userId)
    .all();

  return c.json({
    profile: {
      ...member,
      address: safeJsonParse(member.address_json as string | null, {}),
      family: safeJsonParse(member.family_json as string | null, {}),
      preferences: safeJsonParse(member.preferences_json as string | null, {}),
      notificationPrefs: safeJsonParse(member.notification_prefs_json as string | null, {}),
      privacyPrefs: safeJsonParse(member.privacy_prefs_json as string | null, {}),
      onboardingCompleted: member.onboarding_completed === 1,
    },
    media,
    pendingPolicies,
  });
});

profileRoutes.put("/me", async (c) => {
  const userId = c.get("userId");
  const parsed = profileUpdateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: "Invalid profile data", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const fieldMap: Array<[string, string | number | null]> = [];
  const push = (col: string, val: string | number | null | undefined) => {
    if (val !== undefined) fieldMap.push([col, val]);
  };

  push("name", d.name?.trim());
  push("email", d.email?.trim().toLowerCase());
  push("gender", d.gender);
  push("age", d.age);
  push("dob", d.dob);
  push("city", d.city?.trim());
  push("sub_caste", d.subCaste?.trim());
  push("caste", d.caste?.trim());
  push("religion", d.religion?.trim());
  push("mother_tongue", d.motherTongue?.trim());
  push("marital_status", d.maritalStatus);
  push("height_cm", d.heightCm);
  push("education", d.education?.trim());
  push("profession", d.profession?.trim());
  push("income_range", d.incomeRange?.trim());
  push("diet", d.diet);
  push("smoke", d.smoke);
  push("drink", d.drink);
  push("about", d.about?.trim());
  push("profile_for", d.profileFor);
  push("family_relation", d.familyRelation === null ? null : d.familyRelation?.trim());
  push("address_json", d.address ? JSON.stringify(d.address) : undefined);
  push("family_json", d.family ? JSON.stringify(d.family) : undefined);
  push(
    "onboarding_completed",
    d.onboardingCompleted === undefined ? undefined : d.onboardingCompleted ? 1 : 0
  );

  if (fieldMap.length === 0) {
    return c.json({ error: "No fields provided to update" }, 400);
  }

  const setSql = fieldMap.map(([col]) => `${col} = ?`).join(", ");
  const values = fieldMap.map(([, val]) => val);

  await c.env.DB.prepare(
    `UPDATE members SET ${setSql}, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(...values, userId)
    .run();

  return c.json({ updated: true });
});

for (const [path, column] of [
  ["/preferences", "preferences_json"],
  ["/privacy", "privacy_prefs_json"],
  ["/notifications", "notification_prefs_json"],
] as const) {
  profileRoutes.put(path, async (c) => {
    const userId = c.get("userId");
    const parsed = jsonSettingsSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Invalid settings payload" }, 400);

    await c.env.DB.prepare(
      `UPDATE members SET ${column} = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(JSON.stringify(parsed.data), userId)
      .run();

    return c.json({ updated: true });
  });
}

profileRoutes.post("/kyc/submit", async (c) => {
  const userId = c.get("userId");
  const parsed = kycSubmitSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: "Invalid KYC document type" }, 400);

  const kycCount = await c.env.DB.prepare(
    `SELECT COUNT(*) as total FROM member_media WHERE member_id = ? AND kind = 'kyc_pan'`
  )
    .bind(userId)
    .first<{ total: number }>();

  if ((kycCount?.total ?? 0) === 0) {
    return c.json({ error: "Upload a KYC document image first via /api/media/upload" }, 400);
  }

  const member = await c.env.DB.prepare(`SELECT name FROM members WHERE id = ?`)
    .bind(userId)
    .first<{ name: string }>();

  await c.env.DB.prepare(
    `UPDATE members
     SET verification_status = 'Pending', kyc_document_type = ?, kyc_submitted_at = datetime('now'),
         kyc_reject_reason = NULL, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(parsed.data.documentType, userId)
    .run();

  await logActivity(c.env.DB, {
    actorName: member?.name || userId,
    actorId: userId,
    actionText: `Submitted ${parsed.data.documentType} for ID verification`,
    tone: "yellow",
  });

  return c.json({ status: "Pending" });
});

profileRoutes.post("/accept-policy", async (c) => {
  const userId = c.get("userId");
  const parsed = acceptPolicySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid policy payload" }, 400);

  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO policy_acceptances (member_id, content_page_id, version) VALUES (?, ?, ?)`
  )
    .bind(userId, parsed.data.contentPageId, parsed.data.version)
    .run();

  return c.json({ accepted: true });
});

profileRoutes.post("/delete-request", async (c) => {
  const userId = c.get("userId");
  const parsed = deleteRequestSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: "Invalid request" }, 400);

  const member = await c.env.DB.prepare(`SELECT name FROM members WHERE id = ?`)
    .bind(userId)
    .first<{ name: string }>();

  const id = `DEL-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare(
    `INSERT INTO deletion_requests (id, member_id, reason, status) VALUES (?, ?, ?, 'Pending')`
  )
    .bind(id, userId, parsed.data.reason?.trim() ?? null)
    .run();

  await logActivity(c.env.DB, {
    actorName: member?.name || userId,
    actorId: userId,
    actionText: "Requested account deletion",
    tone: "red",
  });

  return c.json({ id, status: "Pending" }, 201);
});

export { profileRoutes };