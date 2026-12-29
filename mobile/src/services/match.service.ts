import { mobileRequest } from "./api";

export interface MatchQuery {
  search?: string;
  city?: string;
  plan?: "Free" | "Silver" | "Gold";
  education?: string;
  verified?: boolean;
  minAge?: number;
  maxAge?: number;
  gender?: "Male" | "Female";
  page?: number;
  limit?: number;
}

export const matchService = {
  getMatches: (query: MatchQuery = {}) => {
    const qs = new URLSearchParams();
    if (query.search) qs.set("search", query.search);
    if (query.city) qs.set("city", query.city);
    if (query.plan) qs.set("plan", query.plan);
    if (query.education) qs.set("education", query.education);
    if (query.verified) qs.set("verified", "1");
    if (query.minAge !== undefined) qs.set("minAge", String(query.minAge));
    if (query.maxAge !== undefined) qs.set("maxAge", String(query.maxAge));
    if (query.gender) qs.set("gender", query.gender);
    if (query.page !== undefined) qs.set("page", String(query.page));
    if (query.limit !== undefined) qs.set("limit", String(query.limit));
    const s = qs.toString();
    return mobileRequest<{
      matches: Array<Record<string, unknown>>;
      pagination: { page: number; limit: number; total: number };
    }>(`/matches${s ? `?${s}` : ""}`);
  },

  getProfileById: (id: string) =>
    mobileRequest<{ profile: Record<string, unknown> }>(
      `/matches/${encodeURIComponent(id)}`
    ),

  getSaved: () =>
    mobileRequest<{ matches: Array<Record<string, unknown>> }>("/matches/saved"),

  saveProfile: (targetId: string) =>
    mobileRequest<{ saved: boolean }>(
      `/matches/saved/${encodeURIComponent(targetId)}`,
      { method: "POST" }
    ),

  unsaveProfile: (targetId: string) =>
    mobileRequest<{ saved: boolean }>(
      `/matches/saved/${encodeURIComponent(targetId)}`,
      { method: "DELETE" }
    ),

  getBlocked: () =>
    mobileRequest<{ blocked: Array<Record<string, unknown>> }>(
      "/matches/blocked"
    ),

  blockUser: (targetId: string, reason?: string) =>
    mobileRequest<{ blocked: boolean }>(
      `/matches/block/${encodeURIComponent(targetId)}`,
      { method: "POST", body: { reason } }
    ),

  unblockUser: (targetId: string) =>
    mobileRequest<{ blocked: boolean }>(
      `/matches/block/${encodeURIComponent(targetId)}`,
      { method: "DELETE" }
    ),

  reportIssue: (payload: {
    targetMemberId?: string;
    issue: string;
    description: string;
    priority?: "High" | "Medium" | "Low";
  }) =>
    mobileRequest<{ id: string; ticket: string; status: string }>(
      "/matches/report",
      { method: "POST", body: payload }
    ),
};