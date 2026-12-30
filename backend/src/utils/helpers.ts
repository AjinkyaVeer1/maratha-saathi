export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function normalizeMobile(input: string): string {
  const digits = input.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

export function canonicalPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function generateOtp6(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}

function getIstDateStamp(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(now);

  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  return `${day}${month}${year}`;
}

export function nowIstSql(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

export async function generateDailyMemberId(
  db: D1Database,
  now = new Date()
): Promise<string> {
  const prefix = `MS-${getIstDateStamp(now)}`;

  const rows = await db
    .prepare("SELECT id FROM members WHERE id LIKE ?")
    .bind(`${prefix}%`)
    .all<{ id: string }>();

  let maxSerial = 0;
  for (const row of rows.results ?? []) {
    const suffix = row.id.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const n = Number.parseInt(suffix, 10);
      if (Number.isSafeInteger(n) && n > maxSerial) {
        maxSerial = n;
      }
    }
  }

  return `${prefix}${maxSerial + 1}`;
}

export async function logActivity(
  db: D1Database,
  entry: {
    actorName: string;
    actorId?: string | null;
    actionText: string;
    targetName?: string | null;
    targetId?: string | null;
    tone?: "green" | "orange" | "yellow" | "red";
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO activity_logs (id, actor_name, actor_id, action_text, target_name, target_id, tone)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      `ACT-${crypto.randomUUID().slice(0, 8)}`,
      entry.actorName,
      entry.actorId ?? null,
      entry.actionText,
      entry.targetName ?? null,
      entry.targetId ?? null,
      entry.tone ?? "orange"
    )
    .run();
}

export async function pushMemberNotification(
  db: D1Database,
  input: {
    memberId: string;
    title: string;
    body: string;
    targetScreen?: string | null;
    targetId?: string | null;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO member_notifications (id, member_id, title, body, target_screen, target_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(
      crypto.randomUUID(),
      input.memberId,
      input.title,
      input.body,
      input.targetScreen ?? null,
      input.targetId ?? null
    )
    .run();
}

