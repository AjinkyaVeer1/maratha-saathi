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

const mediaRoutes = new Hono<AppEnv>();

// Direct upload through Worker -> R2 binding (multipart form-data)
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

  // Enforce max 3 profile photos per member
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
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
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

const signedQuerySchema = z.object({
  key: z.string().min(5),
});

// Return short-lived presigned R2 URL (used once Cloudflare R2 keys are configured)
mediaRoutes.get("/signed-url", async (c) => {
  const userId = c.get("userId");
  const role = c.get("role");
  const isAdmin = role !== "member";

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

// Proxy private object straight from R2 binding (used for local dev and admin PAN viewer)
mediaRoutes.get("/object/:id", async (c) => {
  const userId = c.get("userId");
  const role = c.get("role");
  const isAdmin = role !== "member";

  const row = await c.env.DB.prepare(
    "SELECT member_id, kind, r2_key, content_type FROM member_media WHERE id = ?"
  )
    .bind(c.req.param("id"))
    .first<{
      member_id: string;
      kind: string;
      r2_key: string;
      content_type: string;
    }>();

  if (!row) {
    return c.json({ error: "Media not found" }, 404);
  }
  if (row.kind === "kyc_pan" && !isAdmin && row.member_id !== userId) {
    return c.json({ error: "Forbidden" }, 403);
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

export { mediaRoutes };