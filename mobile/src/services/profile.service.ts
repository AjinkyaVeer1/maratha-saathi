import { mobileRequest } from "./api";

export const profileService = {
  getMe: () =>
    mobileRequest<{
      profile: Record<string, unknown>;
      media: Array<Record<string, unknown>>;
      pendingPolicies: Array<{
        id: string;
        title: string;
        slug: string;
        version: string;
      }>;
    }>("/profile/me"),

  updateProfile: (payload: Record<string, unknown>) =>
    mobileRequest<{ updated: boolean }>("/profile/me", {
      method: "PUT",
      body: payload,
    }),

  updatePreferences: (payload: Record<string, unknown>) =>
    mobileRequest<{ updated: boolean }>("/profile/preferences", {
      method: "PUT",
      body: payload,
    }),

  updatePrivacy: (payload: Record<string, unknown>) =>
    mobileRequest<{ updated: boolean }>("/profile/privacy", {
      method: "PUT",
      body: payload,
    }),

  updateNotificationPrefs: (payload: Record<string, unknown>) =>
    mobileRequest<{ updated: boolean }>("/profile/notifications", {
      method: "PUT",
      body: payload,
    }),

  submitKyc: (
    documentType: "PAN" | "Aadhaar" | "Passport" | "Driving License" = "PAN"
  ) =>
    mobileRequest<{ status: string }>("/profile/kyc/submit", {
      method: "POST",
      body: { documentType },
    }),

  acceptPolicy: (contentPageId: string, version: string) =>
    mobileRequest<{ accepted: boolean }>("/profile/accept-policy", {
      method: "POST",
      body: { contentPageId, version },
    }),

  requestAccountDeletion: (reason?: string) =>
    mobileRequest<{ id: string; status: string }>("/profile/delete-request", {
      method: "POST",
      body: { reason },
    }),

  // Public content/dropdown endpoints
  getMasterData: () =>
    mobileRequest<{
      data: Record<string, Array<{ id: string; label: string; value: string }>>;
    }>("/public/master-data", { skipAuth: true }),

  getContentBySlug: (slug: string) =>
    mobileRequest<{ page: Record<string, unknown> }>(
      `/public/content/by-slug?slug=${encodeURIComponent(slug)}`,
      { skipAuth: true }
    ),

  getBlogs: (params?: { category?: string; home?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.home) qs.set("home", "1");
    const query = qs.toString();
    return mobileRequest<{ posts: Array<Record<string, unknown>> }>(
      `/public/blogs${query ? `?${query}` : ""}`,
      { skipAuth: true }
    );
  },
};