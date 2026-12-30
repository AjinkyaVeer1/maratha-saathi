import { Hono, type MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { handleScheduled } from "./jobs/scheduled";
import {
  requireActiveAdmin,
  requireAuth,
  requirePermission,
  requireRole,
} from "./middlewares/auth";
import { adminContentRoutes } from "./routes/adminContent";
import { adminOpsRoutes } from "./routes/adminOps";
import { authRoutes } from "./routes/auth";
import { chatRoutes } from "./routes/chat";
import { interestsRoutes } from "./routes/interests";
import { matchesRoutes } from "./routes/matches";
import { mediaRoutes } from "./routes/media";
import { paymentsRoutes } from "./routes/payments";
import { profileRoutes } from "./routes/profile";
import { publicRoutes } from "./routes/public";
import type { AppEnv } from "./types/env";

const app = new Hono<AppEnv>();

const guardModule = (moduleKey: string): MiddlewareHandler<AppEnv> => {
  return (c, next) => {
    const minLevel =
      c.req.method === "GET" || c.req.method === "HEAD" ? "View" : "Manage";
    return requirePermission(moduleKey, minLevel)(c, next);
  };
};

app.use("*", secureHeaders());
app.use("/api/*", async (c, next) => {
  const origins = (c.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((item: string) => item.trim())
    .filter(Boolean);

  const middleware = cors({
    origin: origins.length > 0 ? origins : "*",
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: origins.length > 0,
  });
  return middleware(c, next);
});

app.onError((err, c) => {
  console.error("Worker error:", err);
  return c.json({ error: "Internal server error" }, 500);
});

app.get("/api/health", async (c) => {
  const ping = await c.env.DB.prepare("SELECT 1 as ok").first<{ ok: number }>();
  return c.json({
    ok: ping?.ok === 1,
    env: c.env.ENVIRONMENT,
    runtime: "cloudflare-workers",
  });
});

// Public & Auth
app.route("/api/auth", authRoutes);
app.route("/api/public", publicRoutes);

// Authenticated Mobile & Shared APIs
app.use("/api/media/*", requireAuth);
app.route("/api/media", mediaRoutes);

app.use("/api/profile/*", requireAuth);
app.route("/api/profile", profileRoutes);

app.use("/api/matches/*", requireAuth);
app.route("/api/matches", matchesRoutes);

app.use("/api/interests/*", requireAuth);
app.route("/api/interests", interestsRoutes);

app.use("/api/chat/*", requireAuth);
app.route("/api/chat", chatRoutes);

app.use("/api/payments/*", requireAuth);
app.route("/api/payments", paymentsRoutes);

// Role-Protected Admin Console APIs (verifies active DB status + module RBAC)
app.use(
  "/api/admin/*",
  requireAuth,
  requireRole("Super Admin", "Admin", "Support", "Finance"),
  requireActiveAdmin
);

const adminModuleGuards: ReadonlyArray<readonly [string, string]> = [
  ["/api/admin/members", "usersProfile"],
  ["/api/admin/deletion-requests", "usersProfile"],
  ["/api/admin/verification", "verification"],
  ["/api/admin/reports", "reports"],
  ["/api/admin/subscriptions", "subscriptionPayment"],
  ["/api/admin/payments", "subscriptionPayment"],
  ["/api/admin/plans", "subscriptionPayment"],
  ["/api/admin/coupons", "subscriptionPayment"],
  ["/api/admin/notifications", "blogsNotification"],
  ["/api/admin/blogs", "blogsNotification"],
  ["/api/admin/content", "blogsNotification"],
  ["/api/admin/master-data", "masterData"],
];

for (const [base, key] of adminModuleGuards) {
  app.use(base, guardModule(key));
  app.use(`${base}/*`, guardModule(key));
}

app.route("/api/admin", adminOpsRoutes);
app.route("/api/admin", adminContentRoutes);

app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default {
  fetch: app.fetch,
  scheduled: handleScheduled,
} satisfies ExportedHandler<CloudflareBindings>;
