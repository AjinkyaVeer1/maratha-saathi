import type { MiddlewareHandler } from "hono";
import { verify } from "hono/jwt";
import type { AppEnv, AppRole } from "../types/env";

const VALID_ROLES = new Set<AppRole>([
  "member",
  "Super Admin",
  "Admin",
  "Support",
  "Finance",
]);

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