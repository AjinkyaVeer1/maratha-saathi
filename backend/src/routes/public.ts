import { Hono } from "hono";
import type { AppEnv } from "../types/env";
import { safeJsonParse } from "../utils/helpers";

const publicRoutes = new Hono<AppEnv>();

publicRoutes.get("/plans", async (c) => {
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

publicRoutes.get("/master-data", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, category, label, value FROM master_data
     WHERE is_active = 1 ORDER BY category ASC, sort_order ASC, label ASC`
  ).all<{ id: string; category: string; label: string; value: string }>();

  const grouped: Record<string, Array<{ id: string; label: string; value: string }>> = {};
  for (const row of results) {
    if (!grouped[row.category]) grouped[row.category] = [];
    grouped[row.category].push({ id: row.id, label: row.label, value: row.value });
  }
  return c.json({ data: grouped });
});

publicRoutes.get("/content", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, title, slug, version, placements_json, effective_from, ask_reaccept
     FROM content_pages WHERE status = 'Live' ORDER BY title ASC`
  ).all<{
    id: string;
    title: string;
    slug: string;
    version: string;
    placements_json: string;
    effective_from: string | null;
    ask_reaccept: number;
  }>();

  return c.json({
    pages: results.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      version: p.version,
      placements: safeJsonParse<string[]>(p.placements_json, []),
      effectiveFrom: p.effective_from,
      askReaccept: p.ask_reaccept === 1,
    })),
  });
});

publicRoutes.get("/content/by-slug", async (c) => {
  const slug = (c.req.query("slug") ?? "").trim();
  if (!slug) return c.json({ error: "Missing slug query parameter" }, 400);

  const page = await c.env.DB.prepare(
    `SELECT id, title, slug, version, effective_from, content_html, ask_reaccept
     FROM content_pages WHERE slug = ? AND status = 'Live'`
  )
    .bind(slug)
    .first<{
      id: string;
      title: string;
      slug: string;
      version: string;
      effective_from: string | null;
      content_html: string;
      ask_reaccept: number;
    }>();

  if (!page) return c.json({ error: "Page not found" }, 404);
  return c.json({ page });
});

publicRoutes.get("/blogs", async (c) => {
  const category = (c.req.query("category") ?? "").trim();
  const homeOnly = c.req.query("home") === "1";

  const clauses = ["status = 'Published'"];
  const binds: Array<string | number> = [];
  if (category) {
    clauses.push("category = ?");
    binds.push(category);
  }
  if (homeOnly) {
    clauses.push("show_in_home_feed = 1");
  }

  const { results } = await c.env.DB.prepare(
    `SELECT id, title, slug, category, summary, author, cover_r2_key, tags_json, publish_at, views_30d
     FROM blogs WHERE ${clauses.join(" AND ")} ORDER BY publish_at DESC LIMIT 30`
  )
    .bind(...binds)
    .all<{
      id: string;
      title: string;
      slug: string;
      category: string;
      summary: string | null;
      author: string;
      cover_r2_key: string | null;
      tags_json: string;
      publish_at: string | null;
      views_30d: number;
    }>();

  return c.json({
    posts: results.map((b) => ({
      ...b,
      tags: safeJsonParse<string[]>(b.tags_json, []),
    })),
  });
});

publicRoutes.get("/blogs/by-slug", async (c) => {
  const slug = (c.req.query("slug") ?? "").trim();
  if (!slug) return c.json({ error: "Missing slug query parameter" }, 400);

  const post = await c.env.DB.prepare(
    `SELECT * FROM blogs WHERE slug = ? AND status = 'Published'`
  )
    .bind(slug)
    .first<Record<string, unknown> & { id: string; tags_json: string }>();

  if (!post) return c.json({ error: "Blog post not found" }, 404);

  await c.env.DB.prepare(`UPDATE blogs SET views_30d = views_30d + 1 WHERE id = ?`)
    .bind(post.id)
    .run();

  return c.json({ post: { ...post, tags: safeJsonParse<string[]>(post.tags_json, []) } });
});

publicRoutes.get("/blog-cover/:filename", async (c) => {
  const filename = c.req.param("filename");
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(filename)) {
    return c.json({ error: "Invalid filename" }, 400);
  }

  const obj = await c.env.MEDIA_BUCKET.get(`blogs/covers/${filename}`);
  if (!obj) return c.json({ error: "Cover not found" }, 404);

  const ext = filename.split(".").pop()?.toLowerCase();
  const contentType =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  return new Response(obj.body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400",
    },
  });
});

export { publicRoutes };