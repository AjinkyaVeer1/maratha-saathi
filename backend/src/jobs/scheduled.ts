import { safeJsonParse } from "../utils/helpers";

interface ScheduledNotificationRow {
  id: string;
  title: string;
  message: string;
  target_screen: string | null;
  channels_json: string;
  audience_json: string;
}

export async function handleScheduled(
  controller: ScheduledController,
  env: CloudflareBindings,
  _ctx: ExecutionContext
): Promise<void> {
  const refDate = new Date(controller.scheduledTime || Date.now());
  const todayIso = refDate.toISOString().slice(0, 10);
  const nowIso = refDate.toISOString();

  // 1. Update coupon statuses based on start/end dates
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE coupons
       SET status = 'Expired', updated_at = datetime('now')
       WHERE status = 'Active' AND end_date IS NOT NULL AND end_date != '' AND end_date < ?`
    ).bind(todayIso),
    env.DB.prepare(
      `UPDATE coupons
       SET status = 'Active', updated_at = datetime('now')
       WHERE status = 'Scheduled' AND start_date IS NOT NULL AND start_date != '' AND start_date <= ?`
    ).bind(todayIso),
  ]);

  // 2. Publish scheduled blog posts whose publish_at time has passed
  await env.DB.prepare(
    `UPDATE blogs
     SET status = 'Published', updated_at = datetime('now')
     WHERE status = 'Scheduled' AND publish_at IS NOT NULL AND publish_at != ''
       AND datetime(publish_at) <= datetime(?)`
  )
    .bind(nowIso)
    .run();

  // 3. Expire past-due subscriptions and downgrade members with no remaining active plan
  await env.DB.prepare(
    `UPDATE subscriptions
     SET status = 'Expired'
     WHERE status = 'Active' AND datetime(expires_at) < datetime(?)`
  )
    .bind(nowIso)
    .run();

  await env.DB.prepare(
    `UPDATE members
     SET plan = 'Free', updated_at = datetime('now')
     WHERE plan IN ('Silver', 'Gold')
       AND NOT EXISTS (
         SELECT 1 FROM subscriptions s
         WHERE s.member_id = members.id AND s.status = 'Active'
       )`
  ).run();

  // 4. Dispatch due scheduled notifications (in-app inbox; hook push provider here later)
  const { results: dueNotifications } = await env.DB.prepare(
    `SELECT id, title, message, target_screen, channels_json, audience_json
     FROM notifications
     WHERE status = 'Scheduled' AND scheduled_for IS NOT NULL AND scheduled_for != ''
       AND datetime(scheduled_for) <= datetime(?)`
  )
    .bind(nowIso)
    .all<ScheduledNotificationRow>();

  for (const notif of dueNotifications) {
    const channels = safeJsonParse<string[]>(notif.channels_json, []);
    const audience = safeJsonParse<Record<string, unknown>>(notif.audience_json, {});
    let deliveredCount = 0;

    if (channels.includes("In-app list")) {
      const planFilter =
        typeof audience.plan === "string" && audience.plan !== "All plans"
          ? audience.plan
          : null;

      const { results: recipients } = planFilter
        ? await env.DB.prepare(
            `SELECT id FROM members WHERE plan = ? AND COALESCE(is_deleted, 0) = 0 LIMIT 500`
          )
            .bind(planFilter)
            .all<{ id: string }>()
        : await env.DB.prepare(
            `SELECT id FROM members WHERE COALESCE(is_deleted, 0) = 0 LIMIT 500`
          ).all<{ id: string }>();

      if (recipients.length > 0) {
        await env.DB.batch(
          recipients.map((r) =>
            env.DB.prepare(
              `INSERT INTO member_notifications (id, member_id, title, body, target_screen)
               VALUES (?, ?, ?, ?, ?)`
            ).bind(crypto.randomUUID(), r.id, notif.title, notif.message, notif.target_screen ?? null)
          )
        );
        deliveredCount = recipients.length;
      }
    }

    await env.DB.prepare(
      `UPDATE notifications
       SET status = 'Sent', delivered_count = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(deliveredCount, notif.id)
      .run();
  }
}