export async function handleScheduled(
  _controller: ScheduledController,
  env: CloudflareBindings,
  _ctx: ExecutionContext
): Promise<void> {
  const todayIso = new Date().toISOString().slice(0, 10);

  // Mark past-end-date Active coupons as Expired
  await env.DB.prepare(
    `UPDATE coupons
     SET status = 'Expired', updated_at = datetime('now')
     WHERE status = 'Active' AND end_date IS NOT NULL AND end_date != '' AND end_date < ?`
  )
    .bind(todayIso)
    .run();

  // Promote Scheduled coupons whose start date has arrived
  await env.DB.prepare(
    `UPDATE coupons
     SET status = 'Active', updated_at = datetime('now')
     WHERE status = 'Scheduled' AND start_date IS NOT NULL AND start_date != '' AND start_date <= ?`
  )
    .bind(todayIso)
    .run();
}