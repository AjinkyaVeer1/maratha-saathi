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