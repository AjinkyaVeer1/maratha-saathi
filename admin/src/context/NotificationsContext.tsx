import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ADMIN_TOKEN_KEY, apiClient, getApiErrorMessage } from "../api/client";

export type NotificationType = "Broadcast" | "Automatic";
export type NotificationChannel = "Push" | "In-app list" | "SMS" | "WhatsApp";
export type NotificationStatus = "Sent" | "Scheduled" | "Draft" | "Live";
export type AudienceScope = "Segment" | "All members" | "Individual";
export type ScheduleMode = "Send now" | "Schedule" | "Repeat";
export type RepeatFrequency = "Daily" | "Weekly" | "Monthly";

export interface NotificationAudience {
  scope: AudienceScope;
  plan: "All plans" | "Gold" | "Silver" | "Free";
  planStatus: "Any status" | "Active" | "Expiring in 7 days" | "Expired";
  city: string;
  customLabel: string;
  estimatedCount: number;
}

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  triggerEvent: string;
  targetScreen: string;
  channels: NotificationChannel[];
  audience: NotificationAudience;
  status: NotificationStatus;
  scheduleMode: ScheduleMode;
  scheduleDate: string;
  scheduleTime: string;
  repeatFrequency: RepeatFrequency;
  sendTimeLabel: string;
  delivered: number;
  deliveredNote: string;
  opened: number;
  createdBy: string;
  createdAt: string;
  lastEdited: string;
  createdAtMs: number;
}

export type NotificationInput = Omit<
  NotificationRecord,
  "id" | "createdAt" | "lastEdited" | "createdAtMs" | "createdBy"
>;

interface NotificationsContextValue {
  notifications: NotificationRecord[];
  loading: boolean;
  error: string | null;
  refreshNotifications: () => Promise<void>;
  createNotification: (input: NotificationInput) => Promise<NotificationRecord>;
  updateNotification: (id: string, input: NotificationInput) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null
);

function mapBackendNotification(
  raw: Record<string, unknown>
): NotificationRecord {
  const audienceRaw =
    raw.audience && typeof raw.audience === "object"
      ? (raw.audience as Record<string, unknown>)
      : {};
  const channelsRaw = Array.isArray(raw.channels) ? raw.channels : ["In-app list"];
  const createdStr = String(raw.created_at ?? "");
  const updatedStr = String(raw.updated_at ?? createdStr);
  const parsedMs = Date.parse(
    updatedStr.includes("T") ? updatedStr : `${updatedStr.replace(" ", "T")}Z`
  );

  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? ""),
    message: String(raw.message ?? ""),
    type: raw.type === "Automatic" ? "Automatic" : "Broadcast",
    triggerEvent: "",
    targetScreen: String(raw.target_screen ?? "Home"),
    channels: channelsRaw.filter(
      (ch): ch is NotificationChannel =>
        ch === "Push" || ch === "In-app list" || ch === "SMS" || ch === "WhatsApp"
    ),
    audience: {
      scope:
        audienceRaw.scope === "All members" || audienceRaw.scope === "Individual"
          ? audienceRaw.scope
          : "Segment",
      plan:
        audienceRaw.plan === "Gold" ||
        audienceRaw.plan === "Silver" ||
        audienceRaw.plan === "Free"
          ? audienceRaw.plan
          : "All plans",
      planStatus:
        audienceRaw.planStatus === "Active" ||
        audienceRaw.planStatus === "Expiring in 7 days" ||
        audienceRaw.planStatus === "Expired"
          ? audienceRaw.planStatus
          : "Any status",
      city: String(audienceRaw.city ?? "All cities"),
      customLabel: String(audienceRaw.customLabel ?? "All members"),
      estimatedCount: Number(audienceRaw.estimatedCount ?? 0) || 0,
    },
    status:
      raw.status === "Scheduled" ||
      raw.status === "Draft" ||
      raw.status === "Live"
        ? raw.status
        : "Sent",
    scheduleMode:
      raw.schedule_mode === "Schedule" || raw.schedule_mode === "Repeat"
        ? raw.schedule_mode
        : "Send now",
    scheduleDate: String(raw.scheduled_for ?? "").slice(0, 10),
    scheduleTime: String(raw.scheduled_for ?? "").slice(11, 16),
    repeatFrequency: "Weekly",
    sendTimeLabel: String(raw.scheduled_for ?? updatedStr),
    delivered: Number(raw.delivered_count ?? 0) || 0,
    deliveredNote: "",
    opened: Number(raw.opened_count ?? 0) || 0,
    createdBy: String(raw.created_by ?? "Admin"),
    createdAt: createdStr,
    lastEdited: updatedStr,
    createdAtMs: Number.isNaN(parsedMs) ? Date.now() : parsedMs,
  };
}

function toBackendPayload(input: NotificationInput) {
  const scheduledFor =
    input.scheduleDate && input.scheduleTime
      ? `${input.scheduleDate}T${input.scheduleTime}:00Z`
      : input.scheduleDate || null;

  return {
    title: input.title.trim(),
    message: input.message.trim(),
    type: input.type,
    channels: input.channels.length > 0 ? input.channels : ["In-app list"],
    audience: input.audience,
    targetScreen: input.targetScreen || undefined,
    status: input.status,
    scheduleMode: input.scheduleMode,
    scheduledFor,
  };
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshNotifications = useCallback(async () => {
    if (!localStorage.getItem(ADMIN_TOKEN_KEY)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{
        notifications: Array<Record<string, unknown>>;
      }>("/admin/notifications");
      setNotifications(
        (res.data.notifications ?? []).map(mapBackendNotification)
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load notifications."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  const createNotification = async (
    input: NotificationInput
  ): Promise<NotificationRecord> => {
    const res = await apiClient.post<{ id: string }>(
      "/admin/notifications",
      toBackendPayload(input)
    );
    await refreshNotifications();
    return {
      ...input,
      id: res.data.id,
      createdBy: "Admin",
      createdAt: "Just now",
      lastEdited: "Just now",
      createdAtMs: Date.now(),
    };
  };

  const updateNotification = async (id: string, input: NotificationInput) => {
    await apiClient.put(`/admin/notifications/${id}`, toBackendPayload(input));
    await refreshNotifications();
  };

  const deleteNotification = async (id: string) => {
    await apiClient.delete(`/admin/notifications/${id}`);
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        loading,
        error,
        refreshNotifications,
        createNotification,
        updateNotification,
        deleteNotification,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error(
      "useNotifications must be used within NotificationsProvider"
    );
  }
  return ctx;
}