import type { MiddlewareHandler } from "hono";
import { verify } from "hono/jwt";
import type { AppEnv, AppRole } from "../types/env";
import { safeJsonParse } from "../utils/helpers";

const VALID_ROLES = new Set<AppRole>([
  "member",
  "Super Admin",
  "Admin",
  "Support",
  "Finance",
]);

const LEVEL_RANK: Record<string, number> = {
  None: 0,
  View: 1,
  Manage: 2,
};

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const header = c.req.header("Authorization") ?? "";
  if (!header.startsWith("Bearer ")) {
    return c.json({ error: "Missing bearer token" }, 401);
  }

  const token = header.slice(7).trim();
  if (!token) {
    return c.json({ error: "Empty bearer token" }, 401);
  }

  try {
    const payload = await verify(token, c.env.JWT_SECRET, "HS256");
    const sub = typeof payload.sub === "string" ? payload.sub : "";
    const role = payload.role as AppRole;

    if (!sub || !VALID_ROLES.has(role)) {
      return c.json({ error: "Invalid token claims" }, 401);
    }

    c.set("userId", sub);
    c.set("role", role);
    await next();
  } catch {
    return c.json({ error: "Invalid or expired token" }, 401);
  }
};

export function requireRole(
  ...allowed: AppRole[]
): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const role = c.get("role");
    if (!allowed.includes(role)) {
      return c.json({ error: "Forbidden" }, 403);
    }
    await next();
  };
}

export const requireActiveAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const role = c.get("role");
  if (role === "member") {
    return c.json({ error: "Forbidden" }, 403);
  }

  const admin = await c.env.DB.prepare(
    `SELECT role, permissions_json, status FROM team_members WHERE id = ?`
  )
    .bind(c.get("userId"))
    .first<{ role: AppRole; permissions_json: string; status: string }>();

  if (!admin || admin.status !== "Active") {
    return c.json({ error: "Admin account is inactive or removed" }, 401);
  }

  c.set("role", admin.role);
  c.set("permissions", safeJsonParse<Record<string, string>>(admin.permissions_json, {}));
  await next();
};

export function requirePermission(
  moduleKey: string,
  minLevel: "View" | "Manage"
): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const role = c.get("role");
    if (role === "Super Admin" || role === "Admin") {
      await next();
      return;
    }

    const perms = c.get("permissions") ?? {};
    const current = LEVEL_RANK[perms[moduleKey] ?? "None"] ?? 0;
    if (current < LEVEL_RANK[minLevel]) {
      return c.json({ error: `Missing ${minLevel} access for ${moduleKey}` }, 403);
    }

    await next();
  };
}