import { Hono } from "hono";
import type { AppEnv } from "../types/env";

const chatRoutes = new Hono<AppEnv>();

chatRoutes.get("/conversations", async (c) => {
  const userId = c.get("userId");
  const { results } = await c.env.DB.prepare(
    `SELECT cv.id, cv.last_message_text, cv.last_message_at, cv.created_at,
            m.id AS peer_id, m.name AS peer_name, m.mobile AS peer_mobile,
            m.email AS peer_email, m.city AS peer_city,
            m.family_relation AS peer_family_relation,
            m.verification_status AS peer_verified
     FROM conversations cv
     JOIN members m ON m.id = CASE WHEN cv.member_a_id = ? THEN cv.member_b_id ELSE cv.member_a_id END
     WHERE (cv.member_a_id = ? OR cv.member_b_id = ?)
       AND NOT EXISTS (
         SELECT 1 FROM blocked_users b
         WHERE (b.blocker_id = ? AND b.blocked_id = m.id)
            OR (b.blocker_id = m.id AND b.blocked_id = ?)
       )
     ORDER BY COALESCE(cv.last_message_at, cv.created_at) DESC`
  )
    .bind(userId, userId, userId, userId, userId)
    .all();

  return c.json({ conversations: results, readOnly: true });
});

chatRoutes.get("/conversations/:conversationId/messages", async (c) => {
  const userId = c.get("userId");
  const conversationId = c.req.param("conversationId");

  const conv = await c.env.DB.prepare(
    `SELECT id, member_a_id, member_b_id, created_at FROM conversations WHERE id = ?`
  )
    .bind(conversationId)
    .first<{
      id: string;
      member_a_id: string;
      member_b_id: string;
      created_at: string;
    }>();

  if (!conv) return c.json({ error: "Conversation not found" }, 404);
  if (conv.member_a_id !== userId && conv.member_b_id !== userId) {
    return c.json({ error: "Forbidden" }, 403);
  }

  const peerId = conv.member_a_id === userId ? conv.member_b_id : conv.member_a_id;

  const blocked = await c.env.DB.prepare(
    `SELECT 1 FROM blocked_users
     WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)`
  )
    .bind(userId, peerId, peerId, userId)
    .first();

  if (blocked) {
    return c.json({ error: "Contact details unavailable" }, 403);
  }

  const peer = await c.env.DB.prepare(
    `SELECT id, name, mobile, email, city, family_relation, verification_status
     FROM members WHERE id = ?`
  )
    .bind(peerId)
    .first();

  const { results } = await c.env.DB.prepare(
    `SELECT id, conversation_id, sender_id, body, created_at
     FROM chat_messages WHERE conversation_id = ?
     ORDER BY created_at ASC LIMIT 50`
  )
    .bind(conversationId)
    .all();

  return c.json({ conversation: conv, peer, messages: results, readOnly: true });
});

chatRoutes.post("/conversations/:conversationId/messages", (c) => {
  return c.json(
    {
      error:
        "Direct messaging is disabled. Contact details are shared automatically when a request is accepted.",
    },
    403
  );
});

export { chatRoutes };