import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiClient, getApiErrorMessage } from "../api/client";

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
  createNotification: (
    input: NotificationInput
  ) => Promise<NotificationRecord | null>;
  updateNotification: (id: string, input: NotificationInput) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null
);

function formatNowShort(): string {
  const now = new Date();
  const datePart = now.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
  const timePart = now
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
  return `${datePart}, ${timePart}`;
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<{
        notifications?: NotificationRecord[];
        items?: NotificationRecord[];
      }>("/admin/notifications");
      setNotifications(data.notifications ?? data.items ?? []);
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
  ): Promise<NotificationRecord | null> => {
    setError(null);
    try {
      const { data } = await apiClient.post<{
        notification?: NotificationRecord;
        id?: string;
      }>("/admin/notifications", input);
      const stamp = formatNowShort();
      const created: NotificationRecord = data.notification ?? {
        ...input,
        id:
          data.id ??
          `ntf-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 4)}`,
        createdBy: localStorage.getItem("ms_admin_name") || "Admin",
        createdAt: stamp,
        lastEdited: stamp,
        createdAtMs: Date.now(),
      };
      setNotifications((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not create notification."));
      return null;
    }
  };

  const updateNotification = async (id: string, input: NotificationInput) => {
    setError(null);
    const prev = notifications;
    const stamp = formatNowShort();
    setNotifications((cur) =>
      cur.map((item) =>
        item.id === id ? { ...item, ...input, lastEdited: stamp } : item
      )
    );
    try {
      await apiClient.patch(`/admin/notifications/${id}`, input);
    } catch (err) {
      setNotifications(prev);
      setError(getApiErrorMessage(err, "Could not update notification."));
    }
  };

  const deleteNotification = async (id: string) => {
    setError(null);
    const prev = notifications;
    setNotifications((cur) => cur.filter((item) => item.id !== id));
    try {
      await apiClient.delete(`/admin/notifications/${id}`);
    } catch (err) {
      setNotifications(prev);
      setError(getApiErrorMessage(err, "Could not delete notification."));
    }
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