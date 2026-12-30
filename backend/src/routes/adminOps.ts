import { Hono } from "hono";
import { z } from "zod";
import { requireRole } from "../middlewares/auth";
import type { AppEnv } from "../types/env";
import { logActivity, pushMemberNotification, safeJsonParse } from "../utils/helpers";
import { hashPassword } from "../utils/password";

const memberStatusSchema = z.object({ status: z.enum(["Active", "Suspended"]) });
const verifyActionSchema = z.object({
  action: z.enum(["approve", "reject"]),
  reason: z.string().max(300).optional(),
});
const reportUpdateSchema = z.object({
  status: z.enum(["In Process", "Solved", "Escalated"]),
  priority: z.enum(["High", "Medium", "Low"]).optional(),
});
const createTeamSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.email(),
  mobile: z.string().min(10).max(15),
  password: z.string().min(8),
  role: z.enum(["Super Admin", "Admin", "Support", "Finance"]),
  permissions: z.record(z.string(), z.string()).default({}),
});
const updateTeamSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  mobile: z.string().min(10).max(15).optional(),
  role: z.enum(["Super Admin", "Admin", "Support", "Finance"]).optional(),
  status: z.enum(["Active", "Inactive"]).optional(),
  permissions: z.record(z.string(), z.string()).optional(),
});
const updatePlanSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  pricePaise: z.number().int().min(0).optional(),
  durationDays: z.number().int().min(0).optional(),
  features: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

const adminOpsRoutes = new Hono<AppEnv>();

adminOpsRoutes.get("/dashboard", async (c) => {
  const [members, pendingVer, openReports, notifCount, activeSubs, rev30] =
    await Promise.all([
      c.env.DB.prepare(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN account_status = 'Active' THEN 1 ELSE 0 END) AS active
         FROM members WHERE COALESCE(is_deleted, 0) = 0`
      ).first<{ total: number; active: number }>(),
      c.env.DB.prepare(
        `SELECT COUNT(*) AS total FROM members WHERE verification_status = 'Pending' AND COALESCE(is_deleted, 0) = 0`
      ).first<{ total: number }>(),
      c.env.DB.prepare(
        `SELECT COUNT(*) AS total FROM reports WHERE status IN ('In Process', 'Escalated')`
      ).first<{ total: number }>(),
      c.env.DB.prepare(`SELECT COUNT(*) AS total FROM notifications`).first<{ total: number }>(),
      c.env.DB.prepare(
        `SELECT COUNT(*) AS total FROM subscriptions WHERE status = 'Active'`
      ).first<{ total: number }>(),
      c.env.DB.prepare(
        `SELECT COALESCE(SUM(amount_paise), 0) AS total FROM payments
         WHERE status = 'Paid' AND created_at >= datetime('now', '-30 days')`
      ).first<{ total: number }>(),
    ]);

  return c.json({
    stats: {
      totalMembers: members?.total ?? 0,
      activeMembers: members?.active ?? 0,
      pendingVerification: pendingVer?.total ?? 0,
      openReports: openReports?.total ?? 0,
      notificationsCount: notifCount?.total ?? 0,
      activeSubscriptions: activeSubs?.total ?? 0,
      revenue30dPaise: rev30?.total ?? 0,
    },
  });
});

adminOpsRoutes.get("/members", async (c) => {
  const search = (c.req.query("search") ?? "").trim();
  const status = (c.req.query("status") ?? "").trim();
  const plan = (c.req.query("plan") ?? "").trim();
  const verification = (c.req.query("verification") ?? "").trim();
  const page = Math.max(1, Number.parseInt(c.req.query("page") ?? "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(c.req.query("limit") ?? "20", 10) || 20));
  const offset = (page - 1) * limit;

  const where = ["COALESCE(is_deleted, 0) = 0"];
  const binds: Array<string | number> = [];

  if (status) {
    where.push("account_status = ?");
    binds.push(status);
  }
  if (plan) {
    where.push("plan = ?");
    binds.push(plan);
  }
  if (verification) {
    where.push("verification_status = ?");
    binds.push(verification);
  }
  if (search) {
    const like = `%${search}%`;
    where.push("(LOWER(name) LIKE LOWER(?) OR mobile LIKE ? OR LOWER(id) LIKE LOWER(?))");
    binds.push(like, like, like);
  }

  const { results } = await c.env.DB.prepare(
    `SELECT id, name, mobile, email, gender, age, city, plan, verification_status,
            account_status, onboarding_completed, created_at
     FROM members WHERE ${where.join(" AND ")}
     ORDER BY created_at DESC LIMIT ? OFFSET ?`
  )
    .bind(...binds, limit, offset)
    .all();

  const totalRow = await c.env.DB.prepare(
    `SELECT COUNT(*) AS total FROM members WHERE ${where.join(" AND ")}`
  )
    .bind(...binds)
    .first<{ total: number }>();

  return c.json({ members: results, total: totalRow?.total ?? 0, page, limit });
});

adminOpsRoutes.get("/members/:id", async (c) => {
  const id = c.req.param("id");
  const member = await c.env.DB.prepare(`SELECT * FROM members WHERE id = ?`).bind(id).first();
  if (!member) return c.json({ error: "Member not found" }, 404);

  const [media, payments, subscriptions, reports] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM member_media WHERE member_id = ?`).bind(id).all(),
    c.env.DB.prepare(`SELECT * FROM payments WHERE member_id = ? ORDER BY created_at DESC`).bind(id).all(),
    c.env.DB.prepare(`SELECT * FROM subscriptions WHERE member_id = ? ORDER BY started_at DESC`).bind(id).all(),
    c.env.DB.prepare(`SELECT * FROM reports WHERE member_id = ? ORDER BY created_at DESC`).bind(id).all(),
  ]);

  return c.json({
    member,
    media: media.results,
    payments: payments.results,
    subscriptions: subscriptions.results,
    reports: reports.results,
  });
});

adminOpsRoutes.patch("/members/:id/status", async (c) => {
  const id = c.req.param("id");
  const parsed = memberStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid status" }, 400);

  await c.env.DB.prepare(
    `UPDATE members SET account_status = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(parsed.data.status, id)
    .run();

  await logActivity(c.env.DB, {
    actorName: c.get("userId"),
    actorId: c.get("userId"),
    actionText: `Member status set to ${parsed.data.status}`,
    targetId: id,
    tone: parsed.data.status === "Active" ? "green" : "red",
  });

  return c.json({ id, status: parsed.data.status });
});

adminOpsRoutes.get("/verification", async (c) => {
  const status = c.req.query("status") ?? "Pending";
  const { results } = await c.env.DB.prepare(
    `SELECT m.id, m.name, m.mobile, m.city, m.plan, m.verification_status,
            m.kyc_document_type, m.kyc_submitted_at, m.kyc_reject_reason,
            (SELECT id FROM member_media mm WHERE mm.member_id = m.id AND mm.kind = 'kyc_pan' ORDER BY created_at DESC LIMIT 1) AS kyc_media_id
     FROM members m
     WHERE m.verification_status = ? AND COALESCE(m.is_deleted, 0) = 0
     ORDER BY COALESCE(m.kyc_submitted_at, m.updated_at) DESC`
  )
    .bind(status)
    .all();

  return c.json({ items: results });
});

adminOpsRoutes.patch("/verification/:memberId", async (c) => {
  const memberId = c.req.param("memberId");
  const parsed = verifyActionSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid verification action" }, 400);

  const isApprove = parsed.data.action === "approve";
  const nextStatus = isApprove ? "Verified" : "Not Submitted";

  await c.env.DB.prepare(
    `UPDATE members SET verification_status = ?, kyc_reject_reason = ?, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(nextStatus, isApprove ? null : (parsed.data.reason?.trim() ?? "Document unclear"), memberId)
    .run();

  await pushMemberNotification(c.env.DB, {
    memberId,
    title: isApprove ? "ID Verified" : "Verification update",
    body: isApprove
      ? "Your ID is verified. The Verified badge is now active on your profile."
      : `Please re-upload your ID: ${parsed.data.reason?.trim() || "Document unclear"}.`,
    targetScreen: "Verification",
  });

  await logActivity(c.env.DB, {
    actorName: c.get("userId"),
    actorId: c.get("userId"),
    actionText: isApprove ? "Approved ID verification" : "Rejected ID verification",
    targetId: memberId,
    tone: isApprove ? "green" : "red",
  });

  return c.json({ memberId, verificationStatus: nextStatus });
});

adminOpsRoutes.get("/reports", async (c) => {
  const status = (c.req.query("status") ?? "").trim();
  const priority = (c.req.query("priority") ?? "").trim();
  const where: string[] = [];
  const binds: string[] = [];
  if (status) {
    where.push("r.status = ?");
    binds.push(status);
  }
  if (priority) {
    where.push("r.priority = ?");
    binds.push(priority);
  }

  const sql = `SELECT r.*, m.name AS member_name, m.mobile AS member_mobile
               FROM reports r LEFT JOIN members m ON m.id = r.member_id
               ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
               ORDER BY r.created_at DESC`;
  const { results } = await c.env.DB.prepare(sql).bind(...binds).all();
  return c.json({ reports: results });
});

adminOpsRoutes.patch("/reports/:id", async (c) => {
  const id = c.req.param("id");
  const parsed = reportUpdateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid report update" }, 400);

  await c.env.DB.prepare(
    `UPDATE reports SET status = ?, priority = COALESCE(?, priority) WHERE id = ?`
  )
    .bind(parsed.data.status, parsed.data.priority ?? null, id)
    .run();

  await logActivity(c.env.DB, {
    actorName: c.get("userId"),
    actorId: c.get("userId"),
    actionText: `Report moved to ${parsed.data.status}`,
    targetId: id,
    tone: parsed.data.status === "Solved" ? "green" : "yellow",
  });

  return c.json({ id, status: parsed.data.status });
});

adminOpsRoutes.get("/team", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, email, mobile, role, permissions_json, status, last_active_at, created_at
     FROM team_members ORDER BY created_at DESC`
  ).all<Record<string, unknown> & { permissions_json: string }>();

  return c.json({
    team: results.map((t) => ({
      ...t,
      permissions: safeJsonParse<Record<string, string>>(t.permissions_json, {}),
    })),
  });
});

adminOpsRoutes.post("/team", requireRole("Super Admin"), async (c) => {
  const parsed = createTeamSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid team member payload" }, 400);

  const id = `TM-${Date.now().toString().slice(-4)}`;
  const hash = await hashPassword(parsed.data.password);

  await c.env.DB.prepare(
    `INSERT INTO team_members (id, name, email, mobile, password_hash, role, permissions_json, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')`
  )
    .bind(
      id,
      parsed.data.name.trim(),
      parsed.data.email.trim().toLowerCase(),
      parsed.data.mobile.trim(),
      hash,
      parsed.data.role,
      JSON.stringify(parsed.data.permissions)
    )
    .run();

  await logActivity(c.env.DB, {
    actorName: parsed.data.name.trim(),
    actorId: id,
    actionText: `Added to team as ${parsed.data.role}`,
    tone: "green",
  });

  return c.json({ id }, 201);
});

adminOpsRoutes.patch("/team/:id", requireRole("Super Admin"), async (c) => {
  const id = c.req.param("id");
  const parsed = updateTeamSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid update payload" }, 400);

  const d = parsed.data;
  await c.env.DB.prepare(
    `UPDATE team_members
     SET name = COALESCE(?, name), mobile = COALESCE(?, mobile), role = COALESCE(?, role),
         status = COALESCE(?, status), permissions_json = COALESCE(?, permissions_json)
     WHERE id = ?`
  )
    .bind(
      d.name?.trim() ?? null,
      d.mobile?.trim() ?? null,
      d.role ?? null,
      d.status ?? null,
      d.permissions ? JSON.stringify(d.permissions) : null,
      id
    )
    .run();

  return c.json({ id, updated: true });
});

adminOpsRoutes.delete("/team/:id", requireRole("Super Admin"), async (c) => {
  const id = c.req.param("id");
  if (id === c.get("userId")) {
    return c.json({ error: "Cannot delete your own admin account" }, 400);
  }

  const target = await c.env.DB.prepare(
    `SELECT role, status FROM team_members WHERE id = ?`
  )
    .bind(id)
    .first<{ role: string; status: string }>();

  if (!target) {
    return c.json({ error: "Team member not found" }, 404);
  }

  if (target.role === "Super Admin" && target.status === "Active") {
    const countRow = await c.env.DB.prepare(
      `SELECT COUNT(*) AS total FROM team_members WHERE role = 'Super Admin' AND status = 'Active' AND id != ?`
    )
      .bind(id)
      .first<{ total: number }>();

    if ((countRow?.total ?? 0) === 0) {
      return c.json({ error: "Cannot delete the last active Super Admin" }, 400);
    }
  }

  await c.env.DB.prepare(`DELETE FROM team_members WHERE id = ?`).bind(id).run();
  return c.json({ deleted: true });
});

adminOpsRoutes.get("/activity", async (c) => {
  const limit = Math.min(200, Math.max(1, Number.parseInt(c.req.query("limit") ?? "50", 10) || 50));
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT ?`
  )
    .bind(limit)
    .all();
  return c.json({ activity: results });
});

adminOpsRoutes.get("/subscriptions", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT s.*, m.name AS member_name, m.mobile AS member_mobile
     FROM subscriptions s LEFT JOIN members m ON m.id = s.member_id
     ORDER BY s.started_at DESC LIMIT 200`
  ).all();
  return c.json({ subscriptions: results });
});

adminOpsRoutes.get("/payments", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT p.*, m.name AS member_name, m.mobile AS member_mobile
     FROM payments p LEFT JOIN members m ON m.id = p.member_id
     ORDER BY p.created_at DESC LIMIT 200`
  ).all();
  return c.json({ payments: results });
});

adminOpsRoutes.get("/plans", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM plans ORDER BY sort_order ASC`
  ).all<Record<string, unknown> & { features_json: string }>();

  return c.json({
    plans: results.map((p) => ({
      ...p,
      features: safeJsonParse<string[]>(p.features_json, []),
    })),
  });
});

adminOpsRoutes.put("/plans/:id", requireRole("Super Admin", "Finance"), async (c) => {
  const id = c.req.param("id");
  const parsed = updatePlanSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid plan update" }, 400);

  const d = parsed.data;
  await c.env.DB.prepare(
    `UPDATE plans
     SET name = COALESCE(?, name), price_paise = COALESCE(?, price_paise),
         duration_days = COALESCE(?, duration_days), features_json = COALESCE(?, features_json),
         is_active = COALESCE(?, is_active), updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      d.name?.trim() ?? null,
      d.pricePaise ?? null,
      d.durationDays ?? null,
      d.features ? JSON.stringify(d.features) : null,
      d.isActive === undefined ? null : d.isActive ? 1 : 0,
      id
    )
    .run();

  return c.json({ id, updated: true });
});

adminOpsRoutes.get("/deletion-requests", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT d.*, m.name AS member_name, m.mobile AS member_mobile
     FROM deletion_requests d LEFT JOIN members m ON m.id = d.member_id
     ORDER BY d.created_at DESC`
  ).all();
  return c.json({ requests: results });
});

adminOpsRoutes.patch("/deletion-requests/:id", requireRole("Super Admin", "Admin"), async (c) => {
  const id = c.req.param("id");
  const parsed = z.object({ action: z.enum(["approve", "reject"]) }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid action" }, 400);

  const reqRow = await c.env.DB.prepare(`SELECT member_id, status FROM deletion_requests WHERE id = ?`)
    .bind(id)
    .first<{ member_id: string; status: string }>();
  if (!reqRow) return c.json({ error: "Request not found" }, 404);
  if (reqRow.status !== "Pending") {
    return c.json({ error: "Deletion request has already been processed" }, 409);
  }

  const isApprove = parsed.data.action === "approve";
  const stmts = [
    c.env.DB.prepare(
      `UPDATE deletion_requests SET status = ?, processed_at = datetime('now') WHERE id = ?`
    ).bind(isApprove ? "Approved" : "Rejected", id),
  ];
  if (isApprove) {
    stmts.push(
      c.env.DB.prepare(
        `UPDATE members SET is_deleted = 1, account_status = 'Suspended', updated_at = datetime('now') WHERE id = ?`
      ).bind(reqRow.member_id)
    );
  }
  await c.env.DB.batch(stmts);
  return c.json({ id, status: isApprove ? "Approved" : "Rejected" });
});

export { adminOpsRoutes };