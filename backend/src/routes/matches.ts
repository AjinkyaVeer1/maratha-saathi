import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../types/env";
import { logActivity, safeJsonParse } from "../utils/helpers";

const blockSchema = z.object({
  reason: z.string().max(300).optional(),
});

const reportSchema = z.object({
  targetMemberId: z.string().min(1).optional(),
  issue: z.string().min(2).max(120),
  description: z.string().min(5).max(1000),
  priority: z.enum(["High", "Medium", "Low"]).default("Medium"),
});

interface MatchRow {
  id: string;
  name: string;
  gender: string;
  age: number | null;
  height_cm: number | null;
  city: string | null;
  sub_caste: string | null;
  marital_status: string | null;
  diet: string | null;
  education: string | null;
  profession: string | null;
  income_range: string | null;
  plan: string;
  verification_status: string;
  about: string | null;
  privacy_prefs_json?: string | null;
}

const matchesRoutes = new Hono<AppEnv>();

async function attachPhotosAndPrivacy(
  db: D1Database,
  rows: MatchRow[]
): Promise<Array<Omit<MatchRow, "privacy_prefs_json"> & { photoIds: string[]; photo_visibility: string }>> {
  if (rows.length === 0) return [];
  const placeholders = rows.map(() => "?").join(", ");
  const { results } = await db
    .prepare(
      `SELECT member_id, id FROM member_media
       WHERE kind = 'photo' AND is_visible = 1 AND member_id IN (${placeholders})
       ORDER BY sort_order ASC`
    )
    .bind(...rows.map((r) => r.id))
    .all<{ member_id: string; id: string }>();

  const photoMap = new Map<string, string[]>();
  for (const row of results) {
    const arr = photoMap.get(row.member_id) ?? [];
    arr.push(row.id);
    photoMap.set(row.member_id, arr);
  }
  return rows.map((r) => {
    const privacy = safeJsonParse<Record<string, unknown>>(r.privacy_prefs_json, {});
    const photoVisibility = privacy.photoVisibility === "all" ? "all" : "premium";
    const { privacy_prefs_json: _ignored, ...rest } = r;
    return {
      ...rest,
      photoIds: photoMap.get(r.id) ?? [],
      photo_visibility: photoVisibility,
    };
  });
}

matchesRoutes.get("/", async (c) => {
  const userId = c.get("userId");
  const me = await c.env.DB.prepare(`SELECT gender FROM members WHERE id = ?`)
    .bind(userId)
    .first<{ gender: string }>();

  const search = (c.req.query("search") ?? "").trim();
  const city = (c.req.query("city") ?? "").trim();
  const plan = (c.req.query("plan") ?? "").trim();
  const education = (c.req.query("education") ?? "").trim();
  const diet = (c.req.query("diet") ?? "").trim();
  const maritalStatus = (c.req.query("maritalStatus") ?? "").trim();
  const subCaste = (c.req.query("subCaste") ?? "").trim();
  const verifiedOnly = c.req.query("verified") === "1";
  const minAge = Number.parseInt(c.req.query("minAge") ?? "", 10);
  const maxAge = Number.parseInt(c.req.query("maxAge") ?? "", 10);
  const gender =
    (c.req.query("gender") ?? "").trim() ||
    (me?.gender === "Male" ? "Female" : me?.gender === "Female" ? "Male" : "");
  const page = Math.max(1, Number.parseInt(c.req.query("page") ?? "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(c.req.query("limit") ?? "20", 10) || 20));
  const offset = (page - 1) * limit;

  const where = [
    "m.id != ?",
    "m.account_status = 'Active'",
    "COALESCE(m.is_deleted, 0) = 0",
    "NOT EXISTS (SELECT 1 FROM blocked_users b WHERE (b.blocker_id = ? AND b.blocked_id = m.id) OR (b.blocker_id = m.id AND b.blocked_id = ?))",
  ];
  const binds: Array<string | number> = [userId, userId, userId];

  if (gender === "Male" || gender === "Female") {
    where.push("m.gender = ?");
    binds.push(gender);
  }
  if (city) {
    where.push("LOWER(m.city) = LOWER(?)");
    binds.push(city);
  }
  if (plan === "Free" || plan === "Silver" || plan === "Gold") {
    where.push("m.plan = ?");
    binds.push(plan);
  }
  if (education) {
    where.push("LOWER(m.education) LIKE LOWER(?)");
    binds.push(`%${education}\%`); } if (diet) { where.push("LOWER(m.diet) = LOWER(?)"); binds.push(diet); } if (maritalStatus) { where.push("LOWER(m.marital_status) = LOWER(?)"); binds.push(maritalStatus); } if (subCaste) { where.push("LOWER(m.sub_caste) = LOWER(?)"); binds.push(subCaste); } if (verifiedOnly) { where.push("m.verification_status = 'Verified'"); } if (Number.isFinite(minAge)) { where.push("m.age >= ?"); binds.push(minAge); } if (Number.isFinite(maxAge)) { where.push("m.age <= ?"); binds.push(maxAge); } if (search) { where.push("(LOWER(m.name) LIKE LOWER(?) OR LOWER(m.city) LIKE LOWER(?) OR LOWER(m.profession) LIKE LOWER(?))"); const like = `\%${search}%`;
    binds.push(like, like, like);
  }

  const { results } = await c.env.DB.prepare(
    `SELECT m.id, m.name, m.gender, m.age, m.height_cm, m.city, m.sub_caste,
            m.marital_status, m.diet, m.education, m.profession, m.income_range,
            m.plan, m.verification_status, m.about, m.privacy_prefs_json
     FROM members m
     WHERE ${where.join(" AND ")}
     ORDER BY m.verification_status = 'Verified' DESC, m.plan = 'Gold' DESC, m.updated_at DESC
     LIMIT ? OFFSET ?`
  )
    .bind(...binds, limit, offset)
    .all<MatchRow>();

  const totalRow = await c.env.DB.prepare(
    `SELECT COUNT(*) as total FROM members m WHERE ${where.join(" AND ")}`
  )
    .bind(...binds)
    .first<{ total: number }>();

  return c.json({
    matches: await attachPhotosAndPrivacy(c.env.DB, results),
    pagination: { page, limit, total: totalRow?.total ?? 0 },
  });
});

matchesRoutes.get("/saved", async (c) => {
  const userId = c.get("userId");
  const { results } = await c.env.DB.prepare(
    `SELECT m.id, m.name, m.gender, m.age, m.height_cm, m.city, m.sub_caste,
            m.marital_status, m.diet, m.education, m.profession, m.income_range,
            m.plan, m.verification_status, m.about, m.privacy_prefs_json
     FROM saved_profiles s
     JOIN members m ON m.id = s.target_member_id
     WHERE s.member_id = ? AND COALESCE(m.is_deleted, 0) = 0
     ORDER BY s.created_at DESC`
  )
    .bind(userId)
    .all<MatchRow>();

  return c.json({ matches: await attachPhotosAndPrivacy(c.env.DB, results) });
});

matchesRoutes.post("/saved/:targetId", async (c) => {
  const userId = c.get("userId");
  const targetId = c.req.param("targetId");
  if (targetId === userId) return c.json({ error: "Cannot save own profile" }, 400);

  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO saved_profiles (member_id, target_member_id) VALUES (?, ?)`
  )
    .bind(userId, targetId)
    .run();
  return c.json({ saved: true });
});

matchesRoutes.delete("/saved/:targetId", async (c) => {
  const userId = c.get("userId");
  await c.env.DB.prepare(
    `DELETE FROM saved_profiles WHERE member_id = ? AND target_member_id = ?`
  )
    .bind(userId, c.req.param("targetId"))
    .run();
  return c.json({ saved: false });
});

matchesRoutes.get("/blocked", async (c) => {
  const userId = c.get("userId");
  const { results } = await c.env.DB.prepare(
    `SELECT m.id, m.name, m.city, b.reason, b.created_at
     FROM blocked_users b
     JOIN members m ON m.id = b.blocked_id
     WHERE b.blocker_id = ?
     ORDER BY b.created_at DESC`
  )
    .bind(userId)
    .all();

  return c.json({ blocked: results });
});

matchesRoutes.post("/block/:targetId", async (c) => {
  const userId = c.get("userId");
  const targetId = c.req.param("targetId");
  if (targetId === userId) return c.json({ error: "Cannot block yourself" }, 400);

  const parsed = blockSchema.safeParse(await c.req.json().catch(() => ({})));
  await c.env.DB.prepare(
    `INSERT OR REPLACE INTO blocked_users (blocker_id, blocked_id, reason) VALUES (?, ?, ?)`
  )
    .bind(userId, targetId, parsed.success ? (parsed.data.reason ?? null) : null)
    .run();
  return c.json({ blocked: true });
});

matchesRoutes.delete("/block/:targetId", async (c) => {
  const userId = c.get("userId");
  await c.env.DB.prepare(
    `DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?`
  )
    .bind(userId, c.req.param("targetId"))
    .run();
  return c.json({ blocked: false });
});

matchesRoutes.post("/report", async (c) => {
  const userId = c.get("userId");
  const parsed = reportSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Provide issue and description" }, 400);

  const id = `RPT-${crypto.randomUUID().slice(0, 8)}`; const ticket = `TKT-${Date.now().toString().slice(-5)}`;
  const reportedMemberId = parsed.data.targetMemberId ?? userId;

  await c.env.DB.prepare(
    `INSERT INTO reports (id, ticket, member_id, issue, description, priority, status)
     VALUES (?, ?, ?, ?, ?, ?, 'In Process')`
  )
    .bind(id, ticket, reportedMemberId, parsed.data.issue, parsed.data.description, parsed.data.priority)
    .run();

  await logActivity(c.env.DB, {
    actorName: userId,
    actorId: userId,
    actionText: `Filed report ${ticket}:${parsed.data.issue}`,
    targetId: reportedMemberId,
    tone: "red",
  });

  return c.json({ id, ticket, status: "In Process" }, 201);
});

matchesRoutes.get("/:id", async (c) => {
  const userId = c.get("userId");
  const targetId = c.req.param("id");

  const blocked = await c.env.DB.prepare(
    `SELECT 1 as ok FROM blocked_users
     WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)`
  )
    .bind(userId, targetId, targetId, userId)
    .first();
  if (blocked) return c.json({ error: "Profile unavailable" }, 404);

  const member = await c.env.DB.prepare(
    `SELECT id, name, gender, age, dob, city, sub_caste, caste, religion, mother_tongue,
            marital_status, height_cm, education, profession, income_range, diet, smoke,
            drink, about, plan, verification_status, family_json, privacy_prefs_json
     FROM members WHERE id = ? AND account_status = 'Active' AND COALESCE(is_deleted, 0) = 0`
  )
    .bind(targetId)
    .first<MatchRow & Record<string, unknown>>();

  if (!member) return c.json({ error: "Profile not found" }, 404);

  const [withPhotos] = await attachPhotosAndPrivacy(c.env.DB, [member]);
  return c.json({ profile: withPhotos });
});

export { matchesRoutes };