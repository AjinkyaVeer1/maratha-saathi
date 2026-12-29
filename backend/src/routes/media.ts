import { Hono } from "hono";
import { z } from "zod";
import {
  createSignedGetUrl,
  getPrivateObject,
  putPrivateObject,
} from "../services/r2";
import type { AppEnv } from "../types/env";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_BLOG_COVER_BYTES = 1 * 1024 * 1024; // 1 MB

const mediaRoutes = new Hono<AppEnv>();

// Direct upload for member profile photos (max 3) & KYC PAN image
mediaRoutes.post("/upload", async (c) => {
  const userId = c.get("userId");
  const role = c.get("role");
  const isAdmin = role !== "member";

  const formData = await c.req.formData();
  const file = formData.get("file");
  const memberId = String(formData.get("memberId") ?? "").trim();
  const kind = String(formData.get("kind") ?? "photo");

  if (!file || typeof file === "string") {
    return c.json({ error: "Missing file field" }, 400);
  }
  if (!memberId || (kind !== "photo" && kind !== "kyc_pan")) {
    return c.json({ error: "Invalid memberId or kind" }, 400);
  }
  if (!isAdmin && memberId !== userId) {
    return c.json({ error: "Forbidden" }, 403);
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return c.json({ error: "Only JPG, PNG, or WebP images are allowed" }, 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return c.json({ error: "File exceeds 5 MB limit" }, 400);
  }

  if (kind === "photo") {
    const existing = await c.env.DB.prepare(
      "SELECT COUNT(*) as total FROM member_media WHERE member_id = ? AND kind = 'photo'"
    )
      .bind(memberId)
      .first<{ total: number }>();

    if ((existing?.total ?? 0) >= 3) {
      return c.json({ error: "Maximum 3 profile photos allowed" }, 409);
    }
  }

  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const mediaId = crypto.randomUUID();
  const folder = kind === "kyc_pan" ? "kyc" : "photos";
  const r2Key = `members/${memberId}/${folder}/${mediaId}.${ext}`;

  await putPrivateObject(
    c.env.MEDIA_BUCKET,
    r2Key,
    await file.arrayBuffer(),
    file.type
  );

  await c.env.DB.prepare(
    `INSERT INTO member_media (id, member_id, kind, r2_key, content_type, size_bytes)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(mediaId, memberId, kind, r2Key, file.type, file.size)
    .run();

  return c.json({ id: mediaId, key: r2Key, kind }, 201);
});

// Admin-only blog cover upload (stored outside member_media table)
mediaRoutes.post("/blog-cover", async (c) => {
  if (c.get("role") === "member") {
    return c.json({ error: "Forbidden" }, 403);
  }

  const formData = await c.req.formData();
  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return c.json({ error: "Missing file field" }, 400);
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return c.json({ error: "Only JPG, PNG, or WebP images are allowed" }, 400);
  }
  if (file.size > MAX_BLOG_COVER_BYTES) {
    return c.json({ error: "Cover image exceeds 1 MB limit" }, 400);
  }

  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const r2Key = `blogs/covers/${filename}`;

  await putPrivateObject(
    c.env.MEDIA_BUCKET,
    r2Key,
    await file.arrayBuffer(),
    file.type
  );

  return c.json({ key: r2Key, url: `/api/public/blog-cover/${filename}` }, 201);
});

const signedQuerySchema = z.object({
  key: z.string().min(5),
});

mediaRoutes.get("/signed-url", async (c) => {
  const userId = c.get("userId");
  const isAdmin = c.get("role") !== "member";

  const parsed = signedQuerySchema.safeParse({ key: c.req.query("key") });
  if (!parsed.success || parsed.data.key.includes("..")) {
    return c.json({ error: "Invalid object key" }, 400);
  }
  if (!isAdmin && !parsed.data.key.startsWith(`members/${userId}/photos/`)) {
    return c.json({ error: "Forbidden" }, 403);
  }

  const url = await createSignedGetUrl({
    accountId: c.env.R2_ACCOUNT_ID,
    accessKeyId: c.env.R2_ACCESS_KEY_ID,
    secretAccessKey: c.env.R2_SECRET_ACCESS_KEY,
    bucketName: c.env.R2_BUCKET_NAME,
    key: parsed.data.key,
    expiresInSeconds: 300,
  });

  return c.json({ url, expiresIn: 300 });
});

// Proxy private object straight from R2 binding (enforces KYC, visibility, and block checks)
mediaRoutes.get("/object/:id", async (c) => {
  const userId = c.get("userId");
  const isAdmin = c.get("role") !== "member";

  const row = await c.env.DB.prepare(
    "SELECT member_id, kind, r2_key, content_type, is_visible FROM member_media WHERE id = ?"
  )
    .bind(c.req.param("id"))
    .first<{
      member_id: string;
      kind: string;
      r2_key: string;
      content_type: string;
      is_visible: number;
    }>();

  if (!row) {
    return c.json({ error: "Media not found" }, 404);
  }
  if (!isAdmin && row.member_id !== userId) {
    if (row.kind === "kyc_pan" || row.is_visible !== 1) {
      return c.json({ error: "Forbidden" }, 403);
    }
    const blocked = await c.env.DB.prepare(
      `SELECT 1 FROM blocked_users
       WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)`
    )
      .bind(userId, row.member_id, row.member_id, userId)
      .first();
    if (blocked) {
      return c.json({ error: "Forbidden" }, 403);
    }
  }

  const obj = await getPrivateObject(c.env.MEDIA_BUCKET, row.r2_key);
  if (!obj) {
    return c.json({ error: "Object missing from storage" }, 404);
  }

  return new Response(obj.body, {
    headers: {
      "Content-Type": row.content_type,
      "Cache-Control": "private, max-age=120",
    },
  });
});

mediaRoutes.patch("/:id/visibility", async (c) => {
  const userId = c.get("userId");
  const isAdmin = c.get("role") !== "member";
  const parsed = z.object({ isVisible: z.boolean() }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid visibility payload" }, 400);

  const row = await c.env.DB.prepare("SELECT member_id FROM member_media WHERE id = ?")
    .bind(c.req.param("id"))
    .first<{ member_id: string }>();
  if (!row) return c.json({ error: "Media not found" }, 404);
  if (!isAdmin && row.member_id !== userId) return c.json({ error: "Forbidden" }, 403);

  await c.env.DB.prepare("UPDATE member_media SET is_visible = ? WHERE id = ?")
    .bind(parsed.data.isVisible ? 1 : 0, c.req.param("id"))
    .run();

  return c.json({ id: c.req.param("id"), isVisible: parsed.data.isVisible });
});

mediaRoutes.delete("/:id", async (c) => {
  const userId = c.get("userId");
  const isAdmin = c.get("role") !== "member";

  const row = await c.env.DB.prepare(
    "SELECT member_id, r2_key FROM member_media WHERE id = ?"
  )
    .bind(c.req.param("id"))
    .first<{ member_id: string; r2_key: string }>();
  if (!row) return c.json({ error: "Media not found" }, 404);
  if (!isAdmin && row.member_id !== userId) return c.json({ error: "Forbidden" }, 403);

  await c.env.MEDIA_BUCKET.delete(row.r2_key);
  await c.env.DB.prepare("DELETE FROM member_media WHERE id = ?")
    .bind(c.req.param("id"))
    .run();

  return c.json({ deleted: true });
});

export { mediaRoutes };