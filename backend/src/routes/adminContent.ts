import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../types/env";
import { logActivity, safeJsonParse } from "../utils/helpers";

const notificationSchema = z.object({
  title: z.string().min(1).max(60),
  message: z.string().min(1).max(240),
  type: z.enum(["Broadcast", "Automatic"]),
  channels: z.array(z.string()).min(1),
  audience: z.record(z.string(), z.unknown()).default({}),
  targetScreen: z.string().optional(),
  status: z.enum(["Sent", "Scheduled", "Draft", "Live"]),
  scheduleMode: z.string().default("Send now"),
  scheduledFor: z.string().nullable().optional(),
});

const contentSchema = z.object({
  title: z.string().min(1).max(120),
  slug: z.string().min(1).max(120),
  status: z.enum(["Live", "Draft"]),
  placements: z.array(z.string()).default([]),
  effectiveFrom: z.string().optional(),
  askReaccept: z.boolean().default(false),
  contentHtml: z.string(),
  publishNewVersion: z.boolean().optional(),
});

const blogSchema = z.object({
  title: z.string().min(1).max(160),
  slug: z.string().min(1).max(160),
  category: z.string().min(1).max(60),
  summary: z.string().max(240).optional(),
  contentHtml: z.string(),
  metaTitle: z.string().max(80).optional(),
  metaDescription: z.string().max(180).optional(),
  status: z.enum(["Published", "Scheduled", "Draft"]),
  publishAt: z.string().nullable().optional(),
  author: z.string().min(1).max(80),
  coverR2Key: z.string().nullable().optional(),
  tags: z.array(z.string()).default([]),
  showInHomeFeed: z.boolean().default(false),
});

const couponSchema = z.object({
  code: z.string().regex(/^[A-Z0-9]{3,20}$/),
  description: z.string().min(1).max(160),
  messageToMember: z.string().max(240).optional(),
  discountType: z.enum(["Percentage", "Flat"]),
  discountValue: z.number().positive(),
  maxDiscountPaise: z.number().int().nonnegative().nullable().optional(),
  minPlanPricePaise: z.number().int().nonnegative().default(0),
  appliesTo: z.array(z.enum(["Silver", "Gold"])).min(1),
  totalUsesLimit: z.number().int().positive().nullable().optional(),
  usesPerMember: z.number().int().positive().default(1),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  eligibility: z.enum(["All members", "New members only", "Free plan only"]).default("All members"),
  combinable: z.boolean().default(false),
  status: z.enum(["Active", "Scheduled", "Expired", "Draft"]),
});

const masterDataSchema = z.object({
  category: z.string().min(1).max(60),
  label: z.string().min(1).max(100),
  value: z.string().min(1).max(100),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

function nextVersion(current: string, status: "Live" | "Draft"): string {
  const m = current.match(/^v(\d+)\.(\d+)$/i);
  if (!m) return status === "Live" ? "v1.0" : "v0.1";
  const major = Number.parseInt(m[1], 10);
  const minor = Number.parseInt(m[2], 10);
  if (major === 0 && status === "Live") return "v1.0";
  return `v${major}.${minor + 1}`;
}

const adminContentRoutes = new Hono<AppEnv>();

// ─── Notifications ──────────────────────────────────────────────────────────
adminContentRoutes.get("/notifications", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM notifications ORDER BY updated_at DESC`
  ).all<Record<string, unknown> & { channels_json: string; audience_json: string }>();

  return c.json({
    notifications: results.map((n) => ({
      ...n,
      channels: safeJsonParse<string[]>(n.channels_json, []),
      audience: safeJsonParse<Record<string, unknown>>(n.audience_json, {}),
    })),
  });
});

adminContentRoutes.post("/notifications", async (c) => {
  const parsed = notificationSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid notification payload" }, 400);

  const d = parsed.data;
  const id = `ntf-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare(
    `INSERT INTO notifications (id, title, message, type, channels_json, audience_json, target_screen, status, schedule_mode, scheduled_for, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      d.title,
      d.message,
      d.type,
      JSON.stringify(d.channels),
      JSON.stringify(d.audience),
      d.targetScreen ?? null,
      d.status,
      d.scheduleMode,
      d.scheduledFor ?? null,
      c.get("userId")
    )
    .run();

  if (d.status === "Sent" && d.type === "Broadcast" && d.channels.includes("In-app list")) {
    const planFilter = typeof d.audience.plan === "string" && d.audience.plan !== "All plans" ? d.audience.plan : null;
    const { results: recipients } = planFilter
      ? await c.env.DB.prepare(`SELECT id FROM members WHERE plan = ? AND COALESCE(is_deleted, 0) = 0 LIMIT 500`)
          .bind(planFilter)
          .all<{ id: string }>()
      : await c.env.DB.prepare(`SELECT id FROM members WHERE COALESCE(is_deleted, 0) = 0 LIMIT 500`)
          .all<{ id: string }>();

    if (recipients.length > 0) {
      await c.env.DB.batch(
        recipients.map((r) =>
          c.env.DB.prepare(
            `INSERT INTO member_notifications (id, member_id, title, body, target_screen)
             VALUES (?, ?, ?, ?, ?)`
          ).bind(crypto.randomUUID(), r.id, d.title, d.message, d.targetScreen ?? null)
        )
      );
      await c.env.DB.prepare(`UPDATE notifications SET delivered_count = ? WHERE id = ?`)
        .bind(recipients.length, id)
        .run();
    }
  }

  await logActivity(c.env.DB, {
    actorName: d.title,
    actorId: id,
    actionText: `Notification created (${d.status})`,
    tone: d.status === "Sent" || d.status === "Live" ? "green" : "orange",
  });

  return c.json({ id }, 201);
});

adminContentRoutes.put("/notifications/:id", async (c) => {
  const id = c.req.param("id");
  const parsed = notificationSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid notification payload" }, 400);

  const d = parsed.data;
  await c.env.DB.prepare(
    `UPDATE notifications
     SET title = ?, message = ?, type = ?, channels_json = ?, audience_json = ?,
         target_screen = ?, status = ?, schedule_mode = ?, scheduled_for = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(d.title, d.message, d.type, JSON.stringify(d.channels), JSON.stringify(d.audience), d.targetScreen ?? null, d.status, d.scheduleMode, d.scheduledFor ?? null, id)
    .run();

  return c.json({ id, updated: true });
});

adminContentRoutes.delete("/notifications/:id", async (c) => {
  await c.env.DB.prepare(`DELETE FROM notifications WHERE id = ?`).bind(c.req.param("id")).run();
  return c.json({ deleted: true });
});

// ─── Content Pages ──────────────────────────────────────────────────────────
adminContentRoutes.get("/content", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM content_pages ORDER BY updated_at DESC`
  ).all<Record<string, unknown> & { placements_json: string; versions_json: string }>();

  return c.json({
    pages: results.map((p) => ({
      ...p,
      placements: safeJsonParse<string[]>(p.placements_json, []),
      versions: safeJsonParse<Array<Record<string, unknown>>>(p.versions_json, []),
    })),
  });
});

adminContentRoutes.post("/content", async (c) => {
  const parsed = contentSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid content page payload" }, 400);

  const d = parsed.data;
  const id = `cnt-${crypto.randomUUID().slice(0, 8)}`;
  const version = d.status === "Live" ? "v1.0" : "v0.1";
  const snapshot = [
    { version, title: d.title, contentHtml: d.contentHtml, status: d.status, date: new Date().toISOString(), updatedBy: c.get("userId") },
  ];

  await c.env.DB.prepare(
    `INSERT INTO content_pages (id, title, slug, version, status, placements_json, effective_from, ask_reaccept, content_html, versions_json, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, d.title, d.slug, version, d.status, JSON.stringify(d.placements), d.effectiveFrom ?? null, d.askReaccept ? 1 : 0, d.contentHtml, JSON.stringify(snapshot), c.get("userId"))
    .run();

  return c.json({ id, version }, 201);
});

adminContentRoutes.put("/content/:id", async (c) => {
  const id = c.req.param("id");
  const parsed = contentSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid content page payload" }, 400);

  const existing = await c.env.DB.prepare(
    `SELECT version, versions_json FROM content_pages WHERE id = ?`
  )
    .bind(id)
    .first<{ version: string; versions_json: string }>();
  if (!existing) return c.json({ error: "Page not found" }, 404);

  const d = parsed.data;
  const version = d.publishNewVersion ? nextVersion(existing.version, d.status) : existing.version;
  const prevVersions = safeJsonParse<Array<Record<string, unknown>>>(existing.versions_json, []);
  const snap = { version, title: d.title, contentHtml: d.contentHtml, status: d.status, date: new Date().toISOString(), updatedBy: c.get("userId") };
  const nextVersions = d.publishNewVersion ? [snap, ...prevVersions] : [snap, ...prevVersions.slice(1)];

  await c.env.DB.prepare(
    `UPDATE content_pages
     SET title = ?, slug = ?, version = ?, status = ?, placements_json = ?, effective_from = ?,
         ask_reaccept = ?, content_html = ?, versions_json = ?, updated_by = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(d.title, d.slug, version, d.status, JSON.stringify(d.placements), d.effectiveFrom ?? null, d.askReaccept ? 1 : 0, d.contentHtml, JSON.stringify(nextVersions), c.get("userId"), id)
    .run();

  return c.json({ id, version });
});

adminContentRoutes.delete("/content/:id", async (c) => {
  await c.env.DB.prepare(`DELETE FROM content_pages WHERE id = ?`).bind(c.req.param("id")).run();
  return c.json({ deleted: true });
});

// ─── Blogs ──────────────────────────────────────────────────────────────────
adminContentRoutes.get("/blogs", async (c) => {
  const { results } = await c.env.DB.prepare(`SELECT * FROM blogs ORDER BY updated_at DESC`).all<
    Record<string, unknown> & { tags_json: string }
  >();
  return c.json({
    posts: results.map((b) => ({ ...b, tags: safeJsonParse<string[]>(b.tags_json, []) })),
  });
});

adminContentRoutes.post("/blogs", async (c) => {
  const parsed = blogSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid blog payload" }, 400);

  const d = parsed.data;
  const id = `blg-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare(
    `INSERT INTO blogs (id, title, slug, category, summary, content_html, meta_title, meta_description, status, publish_at, author, cover_r2_key, tags_json, show_in_home_feed)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, d.title, d.slug, d.category, d.summary ?? null, d.contentHtml, d.metaTitle ?? null, d.metaDescription ?? null, d.status, d.publishAt ?? null, d.author, d.coverR2Key ?? null, JSON.stringify(d.tags), d.showInHomeFeed ? 1 : 0)
    .run();

  return c.json({ id }, 201);
});

adminContentRoutes.put("/blogs/:id", async (c) => {
  const id = c.req.param("id");
  const parsed = blogSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid blog payload" }, 400);

  const d = parsed.data;
  await c.env.DB.prepare(
    `UPDATE blogs
     SET title = ?, slug = ?, category = ?, summary = ?, content_html = ?, meta_title = ?,
         meta_description = ?, status = ?, publish_at = ?, author = ?, cover_r2_key = ?,
         tags_json = ?, show_in_home_feed = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(d.title, d.slug, d.category, d.summary ?? null, d.contentHtml, d.metaTitle ?? null, d.metaDescription ?? null, d.status, d.publishAt ?? null, d.author, d.coverR2Key ?? null, JSON.stringify(d.tags), d.showInHomeFeed ? 1 : 0, id)
    .run();

  return c.json({ id, updated: true });
});

adminContentRoutes.delete("/blogs/:id", async (c) => {
  await c.env.DB.prepare(`DELETE FROM blogs WHERE id = ?`).bind(c.req.param("id")).run();
  return c.json({ deleted: true });
});

// ─── Coupons ────────────────────────────────────────────────────────────────
adminContentRoutes.get("/coupons", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM coupons ORDER BY updated_at DESC`
  ).all<Record<string, unknown> & { applies_to_json: string }>();

  return c.json({
    coupons: results.map((cp) => ({ ...cp, appliesTo: safeJsonParse<string[]>(cp.applies_to_json, []) })),
  });
});

adminContentRoutes.get("/coupons/:id", async (c) => {
  const id = c.req.param("id");
  const coupon = await c.env.DB.prepare(`SELECT * FROM coupons WHERE id = ?`).bind(id).first<
    Record<string, unknown> & { applies_to_json: string }
  >();
  if (!coupon) return c.json({ error: "Coupon not found" }, 404);

  const { results: redemptions } = await c.env.DB.prepare(
    `SELECT r.*, m.name AS member_name
     FROM coupon_redemptions r LEFT JOIN members m ON m.id = r.member_id
     WHERE r.coupon_id = ? ORDER BY r.created_at DESC LIMIT 50`
  )
    .bind(id)
    .all();

  return c.json({
    coupon: { ...coupon, appliesTo: safeJsonParse<string[]>(coupon.applies_to_json, []) },
    redemptions,
  });
});

adminContentRoutes.post("/coupons", async (c) => {
  const parsed = couponSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid coupon payload" }, 400);

  const d = parsed.data;
  const id = `cpn-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare(
    `INSERT INTO coupons (id, code, description, message_to_member, discount_type, discount_value, max_discount_paise, min_plan_price_paise, applies_to_json, total_uses_limit, uses_per_member, start_date, end_date, eligibility, combinable, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, d.code, d.description, d.messageToMember ?? null, d.discountType, d.discountValue, d.maxDiscountPaise ?? null, d.minPlanPricePaise, JSON.stringify(d.appliesTo), d.totalUsesLimit ?? null, d.usesPerMember, d.startDate ?? null, d.endDate ?? null, d.eligibility, d.combinable ? 1 : 0, d.status)
    .run();

  return c.json({ id, code: d.code }, 201);
});

adminContentRoutes.put("/coupons/:id", async (c) => {
  const id = c.req.param("id");
  const parsed = couponSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid coupon payload" }, 400);

  const d = parsed.data;
  await c.env.DB.prepare(
    `UPDATE coupons
     SET code = ?, description = ?, message_to_member = ?, discount_type = ?, discount_value = ?,
         max_discount_paise = ?, min_plan_price_paise = ?, applies_to_json = ?, total_uses_limit = ?,
         uses_per_member = ?, start_date = ?, end_date = ?, eligibility = ?, combinable = ?,
         status = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(d.code, d.description, d.messageToMember ?? null, d.discountType, d.discountValue, d.maxDiscountPaise ?? null, d.minPlanPricePaise, JSON.stringify(d.appliesTo), d.totalUsesLimit ?? null, d.usesPerMember, d.startDate ?? null, d.endDate ?? null, d.eligibility, d.combinable ? 1 : 0, d.status, id)
    .run();

  return c.json({ id, updated: true });
});

adminContentRoutes.patch("/coupons/:id/status", async (c) => {
  const id = c.req.param("id");
  const parsed = z.object({ status: z.enum(["Active", "Scheduled", "Expired", "Draft"]) }).safeParse(
    await c.req.json().catch(() => null)
  );
  if (!parsed.success) return c.json({ error: "Invalid status" }, 400);

  await c.env.DB.prepare(`UPDATE coupons SET status = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(parsed.data.status, id)
    .run();
  return c.json({ id, status: parsed.data.status });
});

adminContentRoutes.delete("/coupons/:id", async (c) => {
  await c.env.DB.prepare(`DELETE FROM coupons WHERE id = ?`).bind(c.req.param("id")).run();
  return c.json({ deleted: true });
});

// ─── Master Data ────────────────────────────────────────────────────────────
adminContentRoutes.get("/master-data", async (c) => {
  const category = (c.req.query("category") ?? "").trim();
  const { results } = category
    ? await c.env.DB.prepare(`SELECT * FROM master_data WHERE category = ? ORDER BY sort_order ASC, label ASC`)
        .bind(category)
        .all()
    : await c.env.DB.prepare(`SELECT * FROM master_data ORDER BY category ASC, sort_order ASC, label ASC`).all();

  return c.json({ items: results });
});

adminContentRoutes.post("/master-data", async (c) => {
  const parsed = masterDataSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid master data payload" }, 400);

  const d = parsed.data;
  const id = `md-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare(
    `INSERT INTO master_data (id, category, label, value, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(id, d.category, d.label, d.value, d.sortOrder, d.isActive ? 1 : 0)
    .run();

  return c.json({ id }, 201);
});

adminContentRoutes.put("/master-data/:id", async (c) => {
  const id = c.req.param("id");
  const parsed = masterDataSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid master data payload" }, 400);

  const d = parsed.data;
  await c.env.DB.prepare(
    `UPDATE master_data SET category = ?, label = ?, value = ?, sort_order = ?, is_active = ? WHERE id = ?`
  )
    .bind(d.category, d.label, d.value, d.sortOrder, d.isActive ? 1 : 0, id)
    .run();

  return c.json({ id, updated: true });
});

adminContentRoutes.delete("/master-data/:id", async (c) => {
  await c.env.DB.prepare(`DELETE FROM master_data WHERE id = ?`).bind(c.req.param("id")).run();
  return c.json({ deleted: true });
});

export { adminContentRoutes };