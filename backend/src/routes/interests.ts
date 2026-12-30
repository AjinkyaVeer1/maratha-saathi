import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../types/env";
import { canonicalPair, pushMemberNotification } from "../utils/helpers";

const createInterestSchema = z.object({
  receiverId: z.string().min(1),
  message: z.string().max(300).optional(),
});

const respondSchema = z.object({
  action: z.enum(["accept", "reject", "withdraw"]),
});

interface ContactMemberRow {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  city: string | null;
  family_relation: string | null;
}

function formatContactCard(member: ContactMemberRow): string {
  const lines = [
    "Contact details shared automatically",
    `Name: ${member.name || "Member"}`,
    `Mobile: ${member.mobile}`,
  ];
  if (member.email) lines.push(`Email: ${member.email}`);
  if (member.city) lines.push(`City: ${member.city}`);
  if (member.family_relation) lines.push(`Managed by: ${member.family_relation}`);
  return lines.join("\n");
}

const interestsRoutes = new Hono<AppEnv>();

interestsRoutes.get("/", async (c) => {
  const userId = c.get("userId");
  const box = c.req.query("box") ?? "received";

  let sql: string;
  let binds: string[];

  if (box === "sent") {
    sql = `SELECT i.*, m.name AS peer_name, m.age AS peer_age, m.city AS peer_city,
                  m.verification_status AS peer_verified, m.id AS peer_id
           FROM interests_requests i JOIN members m ON m.id = i.receiver_id
           WHERE i.sender_id = ? ORDER BY i.updated_at DESC`;
    binds = [userId];
  } else if (box === "declined") {
    sql = `SELECT i.*,
                  CASE WHEN i.sender_id = ? THEN r.name ELSE s.name END AS peer_name,
                  CASE WHEN i.sender_id = ? THEN r.age ELSE s.age END AS peer_age,
                  CASE WHEN i.sender_id = ? THEN r.city ELSE s.city END AS peer_city,
                  CASE WHEN i.sender_id = ? THEN r.verification_status ELSE s.verification_status END AS peer_verified,
                  CASE WHEN i.sender_id = ? THEN r.id ELSE s.id END AS peer_id
           FROM interests_requests i
           JOIN members s ON s.id = i.sender_id
           JOIN members r ON r.id = i.receiver_id
           WHERE (i.sender_id = ? OR i.receiver_id = ?) AND i.status = 'rejected'
           ORDER BY i.updated_at DESC`;
    binds = [userId, userId, userId, userId, userId, userId, userId];
  } else if (box === "accepted") {
    sql = `SELECT i.*,
                  CASE WHEN i.sender_id = ? THEN r.name ELSE s.name END AS peer_name,
                  CASE WHEN i.sender_id = ? THEN r.age ELSE s.age END AS peer_age,
                  CASE WHEN i.sender_id = ? THEN r.city ELSE s.city END AS peer_city,
                  CASE WHEN i.sender_id = ? THEN r.verification_status ELSE s.verification_status END AS peer_verified,
                  CASE WHEN i.sender_id = ? THEN r.id ELSE s.id END AS peer_id,
                  CASE WHEN i.sender_id = ? THEN r.mobile ELSE s.mobile END AS peer_login_mobile,
                  CASE WHEN i.sender_id = ? THEN json_extract(r.family_json, '$.parentMobile') ELSE json_extract(s.family_json, '$.parentMobile') END AS peer_form_mobile
           FROM interests_requests i
           JOIN members s ON s.id = i.sender_id
           JOIN members r ON r.id = i.receiver_id
           WHERE (i.sender_id = ? OR i.receiver_id = ?) AND i.status = 'accepted'
           ORDER BY i.updated_at DESC`;
    binds = [userId, userId, userId, userId, userId, userId, userId, userId, userId];
  } else {
    sql = `SELECT i.*, m.name AS peer_name, m.age AS peer_age, m.city AS peer_city,
                  m.verification_status AS peer_verified, m.id AS peer_id
           FROM interests_requests i JOIN members m ON m.id = i.sender_id
           WHERE i.receiver_id = ? AND i.status = 'pending' ORDER BY i.created_at DESC`;
    binds = [userId];
  }

  const { results } = await c.env.DB.prepare(sql).bind(...binds).all();
  return c.json({ items: results });
});

interestsRoutes.post("/", async (c) => {
  const senderId = c.get("userId");
  const parsed = createInterestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid receiverId" }, 400);

  const { receiverId, message } = parsed.data;
  if (receiverId === senderId) return c.json({ error: "Cannot send request to yourself" }, 400);

  const blocked = await c.env.DB.prepare(
    `SELECT 1 FROM blocked_users
     WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)`
  )
    .bind(senderId, receiverId, receiverId, senderId)
    .first();
  if (blocked) return c.json({ error: "Unable to send request to this member" }, 403);

  const sender = await c.env.DB.prepare(`SELECT name FROM members WHERE id = ?`)
    .bind(senderId)
    .first<{ name: string }>();

  const id = `INT-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare(
    `INSERT INTO interests_requests (id, sender_id, receiver_id, status, message)
     VALUES (?, ?, ?, 'pending', ?)
     ON CONFLICT(sender_id, receiver_id) DO UPDATE SET status = 'pending', message = excluded.message, updated_at = datetime('now')`
  )
    .bind(id, senderId, receiverId, message?.trim() ?? null)
    .run();

  await pushMemberNotification(c.env.DB, {
    memberId: receiverId,
    title: "New Connect Request",
    body: `${sender?.name || "A member"} sent you a connect request.`,
    targetScreen: "Requests",
    targetId: id,
  });

  return c.json({ id, status: "pending" }, 201);
});

interestsRoutes.patch("/:id/respond", async (c) => {
  const userId = c.get("userId");
  const parsed = respondSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Invalid action" }, 400);

  const row = await c.env.DB.prepare(
    `SELECT id, sender_id, receiver_id, status FROM interests_requests WHERE id = ?`
  )
    .bind(c.req.param("id"))
    .first<{ id: string; sender_id: string; receiver_id: string; status: string }>();

  if (!row) return c.json({ error: "Request not found" }, 404);

  const { action } = parsed.data;
  if (action === "withdraw" && row.sender_id !== userId) {
    return c.json({ error: "Only the sender can withdraw" }, 403);
  }
  if ((action === "accept" || action === "reject") && row.receiver_id !== userId) {
    return c.json({ error: "Only the receiver can respond" }, 403);
  }

  const nextStatus =
    action === "accept" ? "accepted" : action === "reject" ? "rejected" : "withdrawn";

  if (action !== "accept") {
    await c.env.DB.prepare(
      `UPDATE interests_requests SET status = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(nextStatus, row.id)
      .run();
    return c.json({ id: row.id, status: nextStatus, conversationId: null });
  }

  const { results: contactRows } = await c.env.DB.prepare(
    `SELECT id, name, mobile, email, city, family_relation
     FROM members WHERE id IN (?, ?)`
  )
    .bind(row.sender_id, row.receiver_id)
    .all<ContactMemberRow>();

  const sender = contactRows.find((m) => m.id === row.sender_id);
  const receiver = contactRows.find((m) => m.id === row.receiver_id);
  if (!sender || !receiver) {
    return c.json({ error: "Member profile not found" }, 404);
  }

  const [a, b] = canonicalPair(row.sender_id, row.receiver_id);
  const conversationId = `CONV-${a}-${b}`;
  const nowIso = new Date().toISOString();
  const senderCard = formatContactCard(sender);
  const receiverCard = formatContactCard(receiver);

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE interests_requests SET status = 'accepted', updated_at = datetime('now') WHERE id = ?`
    ).bind(row.id),
    c.env.DB.prepare(
      `INSERT OR IGNORE INTO conversations (id, member_a_id, member_b_id, last_message_text, last_message_at)
       VALUES (?, ?, ?, ?, ?)`
    ).bind(conversationId, a, b, "Contact details shared", nowIso),
    c.env.DB.prepare(
      `INSERT OR IGNORE INTO chat_messages (id, conversation_id, sender_id, body, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).bind(`CONTACT-${conversationId}-${sender.id}`, conversationId, sender.id, senderCard, nowIso),
    c.env.DB.prepare(
      `INSERT OR IGNORE INTO chat_messages (id, conversation_id, sender_id, body, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).bind(`CONTACT-${conversationId}-${receiver.id}`, conversationId, receiver.id, receiverCard, nowIso),
    c.env.DB.prepare(
      `UPDATE conversations SET last_message_text = ?, last_message_at = ? WHERE id = ?`
    ).bind("Contact details shared", nowIso, conversationId),
  ]);

  await pushMemberNotification(c.env.DB, {
    memberId: row.sender_id,
    title: "Request accepted",
    body: `${receiver.name || "A member"} accepted your request. Contact details are now available.`,
    targetScreen: "Chat",
    targetId: conversationId,
  });

  return c.json({
    id: row.id,
    status: "accepted",
    conversationId,
    peerContact: {
      id: sender.id,
      name: sender.name,
      mobile: sender.mobile,
      email: sender.email,
      city: sender.city,
      familyRelation: sender.family_relation,
    },
  });
});

interestsRoutes.get("/notifications", async (c) => {
  const userId = c.get("userId");
  const { results } = await c.env.DB.prepare(
    `SELECT id, title, body, target_screen, target_id, is_read, created_at
     FROM member_notifications WHERE member_id = ?
     ORDER BY created_at DESC LIMIT 50`
  )
    .bind(userId)
    .all();

  const unread = await c.env.DB.prepare(
    `SELECT COUNT(*) as total FROM member_notifications WHERE member_id = ? AND is_read = 0`
  )
    .bind(userId)
    .first<{ total: number }>();

  return c.json({ notifications: results, unreadCount: unread?.total ?? 0 });
});

interestsRoutes.patch("/notifications/read-all", async (c) => {
  await c.env.DB.prepare(
    `UPDATE member_notifications SET is_read = 1 WHERE member_id = ? AND is_read = 0`
  )
    .bind(c.get("userId"))
    .run();
  return c.json({ ok: true });
});

interestsRoutes.patch("/notifications/:id/read", async (c) => {
  await c.env.DB.prepare(
    `UPDATE member_notifications SET is_read = 1 WHERE id = ? AND member_id = ?`
  )
    .bind(c.req.param("id"), c.get("userId"))
    .run();
  return c.json({ ok: true });
});

export { interestsRoutes };