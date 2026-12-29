import { apiRequest, fetchMediaBlobUrl, setAdminToken } from "../api/client";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: "Super Admin" | "Admin" | "Support" | "Finance";
  permissions: Record<string, string>;
}

export const adminApi = {
  // Auth
  async login(email: string, password: string) {
    const res = await apiRequest<{ token: string; user: AdminUser }>(
      "/auth/admin/login",
      { method: "POST", body: { email, password }, skipAuth: true }
    );
    setAdminToken(res.token);
    localStorage.setItem("ms_admin_user", JSON.stringify(res.user));
    return res;
  },
  logout() {
    setAdminToken(null);
  },
  me: () => apiRequest<{ role: string; user: AdminUser }>("/auth/me"),

  // Dashboard & Activity
  getDashboard: () =>
    apiRequest<{
      stats: {
        totalMembers: number;
        activeMembers: number;
        pendingVerification: number;
        openReports: number;
        notificationsCount: number;
        activeSubscriptions: number;
        revenue30dPaise: number;
      };
    }>("/admin/dashboard"),
  getActivity: (limit = 50) =>
    apiRequest<{ activity: Array<Record<string, unknown>> }>(
      `/admin/activity?limit=${limit}`
    ),

  // Members & Verification
  getMembers: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && String(v) !== "") qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiRequest<{
      members: Array<Record<string, unknown>>;
      total: number;
      page: number;
      limit: number;
    }>(`/admin/members${query ? `?${query}` : ""}`);
  },
  getMemberDetail: (id: string) =>
    apiRequest<{
      member: Record<string, unknown>;
      media: Array<Record<string, unknown>>;
      payments: Array<Record<string, unknown>>;
      subscriptions: Array<Record<string, unknown>>;
      reports: Array<Record<string, unknown>>;
    }>(`/admin/members/${encodeURIComponent(id)}`),
  updateMemberStatus: (id: string, status: "Active" | "Suspended") =>
    apiRequest<{ id: string; status: string }>(
      `/admin/members/${encodeURIComponent(id)}/status`,
      { method: "PATCH", body: { status } }
    ),
  getVerificationQueue: (status = "Pending") =>
    apiRequest<{ items: Array<Record<string, unknown>> }>(
      `/admin/verification?status=${encodeURIComponent(status)}`
    ),
  decideVerification: (
    memberId: string,
    action: "approve" | "reject",
    reason?: string
  ) =>
    apiRequest<{ memberId: string; verificationStatus: string }>(
      `/admin/verification/${encodeURIComponent(memberId)}`,
      { method: "PATCH", body: { action, reason } }
    ),
  loadProtectedMediaUrl: (mediaId: string) => fetchMediaBlobUrl(mediaId),

  // Reports
  getReports: (status?: string, priority?: string) => {
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (priority) qs.set("priority", priority);
    const query = qs.toString();
    return apiRequest<{ reports: Array<Record<string, unknown>> }>(
      `/admin/reports${query ? `?${query}` : ""}`
    );
  },
  updateReport: (
    id: string,
    status: "In Process" | "Solved" | "Escalated",
    priority?: "High" | "Medium" | "Low"
  ) =>
    apiRequest<{ id: string; status: string }>(
      `/admin/reports/${encodeURIComponent(id)}`,
      { method: "PATCH", body: { status, priority } }
    ),

  // Team
  getTeam: () =>
    apiRequest<{ team: Array<Record<string, unknown>> }>("/admin/team"),
  createTeamMember: (payload: {
    name: string;
    email: string;
    mobile: string;
    password: string;
    role: "Super Admin" | "Admin" | "Support" | "Finance";
    permissions: Record<string, string>;
  }) => apiRequest<{ id: string }>("/admin/team", { method: "POST", body: payload }),
  updateTeamMember: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ id: string; updated: boolean }>(
      `/admin/team/${encodeURIComponent(id)}`,
      { method: "PATCH", body: payload }
    ),
  deleteTeamMember: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/admin/team/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  // Billing & Plans
  getSubscriptions: () =>
    apiRequest<{ subscriptions: Array<Record<string, unknown>> }>(
      "/admin/subscriptions"
    ),
  getPayments: () =>
    apiRequest<{ payments: Array<Record<string, unknown>> }>("/admin/payments"),
  getPlans: () =>
    apiRequest<{ plans: Array<Record<string, unknown>> }>("/admin/plans"),
  updatePlan: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ id: string; updated: boolean }>(
      `/admin/plans/${encodeURIComponent(id)}`,
      { method: "PUT", body: payload }
    ),

  // Deletion Requests
  getDeletionRequests: () =>
    apiRequest<{ requests: Array<Record<string, unknown>> }>(
      "/admin/deletion-requests"
    ),
  decideDeletionRequest: (id: string, action: "approve" | "reject") =>
    apiRequest<{ id: string; status: string }>(
      `/admin/deletion-requests/${encodeURIComponent(id)}`,
      { method: "PATCH", body: { action } }
    ),

  // Notifications
  getNotifications: () =>
    apiRequest<{ notifications: Array<Record<string, unknown>> }>(
      "/admin/notifications"
    ),
  createNotification: (payload: Record<string, unknown>) =>
    apiRequest<{ id: string }>("/admin/notifications", {
      method: "POST",
      body: payload,
    }),
  updateNotification: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ id: string; updated: boolean }>(
      `/admin/notifications/${encodeURIComponent(id)}`,
      { method: "PUT", body: payload }
    ),
  deleteNotification: (id: string) =>
    apiRequest<{ deleted: boolean }>(
      `/admin/notifications/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    ),

  // Content Pages
  getContentPages: () =>
    apiRequest<{ pages: Array<Record<string, unknown>> }>("/admin/content"),
  createContentPage: (payload: Record<string, unknown>) =>
    apiRequest<{ id: string; version: string }>("/admin/content", {
      method: "POST",
      body: payload,
    }),
  updateContentPage: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ id: string; version: string }>(
      `/admin/content/${encodeURIComponent(id)}`,
      { method: "PUT", body: payload }
    ),
  deleteContentPage: (id: string) =>
    apiRequest<{ deleted: boolean }>(
      `/admin/content/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    ),

  // Blogs
  getBlogs: () =>
    apiRequest<{ posts: Array<Record<string, unknown>> }>("/admin/blogs"),
  createBlog: (payload: Record<string, unknown>) =>
    apiRequest<{ id: string }>("/admin/blogs", { method: "POST", body: payload }),
  updateBlog: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ id: string; updated: boolean }>(
      `/admin/blogs/${encodeURIComponent(id)}`,
      { method: "PUT", body: payload }
    ),
  deleteBlog: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/admin/blogs/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  // Coupons
  getCoupons: () =>
    apiRequest<{ coupons: Array<Record<string, unknown>> }>("/admin/coupons"),
  getCouponDetail: (id: string) =>
    apiRequest<{
      coupon: Record<string, unknown>;
      redemptions: Array<Record<string, unknown>>;
    }>(`/admin/coupons/${encodeURIComponent(id)}`),
  createCoupon: (payload: Record<string, unknown>) =>
    apiRequest<{ id: string; code: string }>("/admin/coupons", {
      method: "POST",
      body: payload,
    }),
  updateCoupon: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ id: string; updated: boolean }>(
      `/admin/coupons/${encodeURIComponent(id)}`,
      { method: "PUT", body: payload }
    ),
  updateCouponStatus: (
    id: string,
    status: "Active" | "Scheduled" | "Expired" | "Draft"
  ) =>
    apiRequest<{ id: string; status: string }>(
      `/admin/coupons/${encodeURIComponent(id)}/status`,
      { method: "PATCH", body: { status } }
    ),
  deleteCoupon: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/admin/coupons/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  // Master Data
  getMasterData: (category?: string) =>
    apiRequest<{ items: Array<Record<string, unknown>> }>(
      `/admin/master-data${category ? `?category=${encodeURIComponent(category)}` : ""}`
    ),
  createMasterData: (payload: Record<string, unknown>) =>
    apiRequest<{ id: string }>("/admin/master-data", {
      method: "POST",
      body: payload,
    }),
  updateMasterData: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ id: string; updated: boolean }>(
      `/admin/master-data/${encodeURIComponent(id)}`,
      { method: "PUT", body: payload }
    ),
  deleteMasterData: (id: string) =>
    apiRequest<{ deleted: boolean }>(
      `/admin/master-data/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    ),
};