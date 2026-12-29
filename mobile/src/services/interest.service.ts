import { mobileRequest } from "./api";

export const interestService = {
  list: (box: "received" | "sent" | "accepted" = "received") =>
    mobileRequest<{ items: Array<Record<string, unknown>> }>(
      `/interests?box=${box}`
    ),

  send: (receiverId: string, message?: string) =>
    mobileRequest<{ id: string; status: string }>("/interests", {
      method: "POST",
      body: { receiverId, message },
    }),

  respond: (id: string, action: "accept" | "reject" | "withdraw") =>
    mobileRequest<{
      id: string;
      status: string;
      conversationId: string | null;
      peerContact?: {
        id: string;
        name: string;
        mobile: string;
        email: string | null;
        city: string | null;
        familyRelation: string | null;
      };
    }>(`/interests/${encodeURIComponent(id)}/respond`, {
      method: "PATCH",
      body: { action },
    }),

  getNotifications: () =>
    mobileRequest<{
      notifications: Array<Record<string, unknown>>;
      unreadCount: number;
    }>("/interests/notifications"),

  markNotificationRead: (id: string) =>
    mobileRequest<{ ok: boolean }>(
      `/interests/notifications/${encodeURIComponent(id)}/read`,
      { method: "PATCH" }
    ),

  markAllNotificationsRead: () =>
    mobileRequest<{ ok: boolean }>("/interests/notifications/read-all", {
      method: "PATCH",
    }),
};