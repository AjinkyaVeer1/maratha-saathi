import { createContext, type ReactNode, useContext, useState } from "react";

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
  createNotification: (input: NotificationInput) => NotificationRecord;
  updateNotification: (id: string, input: NotificationInput) => void;
  deleteNotification: (id: string) => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(
  null
);

const DAY_MS = 24 * 60 * 60 * 1000;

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

function buildInitialNotifications(): NotificationRecord[] {
  const now = Date.now();

  return [
    {
      id: "ntf-1001",
      title: "Gold plan renewal reminder",
      message:
        "Your Gold plan ends in 7 days. Renew now with code RENEW15 and get 15% off, so your profile stays on top of search.",
      type: "Broadcast",
      triggerEvent: "",
      targetScreen: "Upgrade Plan",
      channels: ["Push", "In-app list"],
      audience: {
        scope: "Segment",
        plan: "Gold",
        planStatus: "Expiring in 7 days",
        city: "All cities",
        customLabel: "Gold, expiring in 7 days",
        estimatedCount: 96,
      },
      status: "Scheduled",
      scheduleMode: "Schedule",
      scheduleDate: "2026-12-26",
      scheduleTime: "18:00",
      repeatFrequency: "Weekly",
      sendTimeLabel: "Tomorrow, 6:00 PM",
      delivered: 0,
      deliveredNote: "Not sent yet",
      opened: 0,
      createdBy: "Tanmay Kalbhor",
      createdAt: "23 Dec, 4:12 PM",
      lastEdited: "24 Dec, 11:40 AM",
      createdAtMs: now - 1 * DAY_MS,
    },
    {
      id: "ntf-1002",
      title: "Winter offer: 20% off Silver",
      message:
        "Use code WINTER20 before 31 Dec to unlock direct contact numbers and unlimited requests on Silver.",
      type: "Broadcast",
      triggerEvent: "",
      targetScreen: "Upgrade Plan",
      channels: ["Push", "SMS"],
      audience: {
        scope: "Segment",
        plan: "Free",
        planStatus: "Active",
        city: "All cities",
        customLabel: "Free members",
        estimatedCount: 10420,
      },
      status: "Sent",
      scheduleMode: "Send now",
      scheduleDate: "",
      scheduleTime: "",
      repeatFrequency: "Monthly",
      sendTimeLabel: "22 Dec, 10:00 AM",
      delivered: 10420,
      deliveredNote: "",
      opened: 5230,
      createdBy: "Tanmay Kalbhor",
      createdAt: "21 Dec, 3:20 PM",
      lastEdited: "22 Dec, 9:55 AM",
      createdAtMs: now - 3 * DAY_MS,
    },
    {
      id: "ntf-1003",
      title: "New Connect Request",
      message: "{name} sent you a connect request. View their profile to respond.",
      type: "Automatic",
      triggerEvent: "On every request",
      targetScreen: "Requests",
      channels: ["Push", "In-app list"],
      audience: {
        scope: "All members",
        plan: "All plans",
        planStatus: "Any status",
        city: "All cities",
        customLabel: "Request receiver",
        estimatedCount: 1203,
      },
      status: "Live",
      scheduleMode: "Send now",
      scheduleDate: "",
      scheduleTime: "",
      repeatFrequency: "Daily",
      sendTimeLabel: "On every request",
      delivered: 1203,
      deliveredNote: "today",
      opened: 904,
      createdBy: "Shantanu Gagare",
      createdAt: "10 Nov, 11:00 AM",
      lastEdited: "18 Dec, 2:15 PM",
      createdAtMs: now - 7 * DAY_MS,
    },
    {
      id: "ntf-1004",
      title: "Gold Plan Active",
      message:
        "Welcome to Gold. Your plan is now active with priority visibility and verified contact access.",
      type: "Automatic",
      triggerEvent: "On payment success",
      targetScreen: "Upgrade Plan",
      channels: ["Push", "In-app list"],
      audience: {
        scope: "Segment",
        plan: "Gold",
        planStatus: "Active",
        city: "All cities",
        customLabel: "New Gold members",
        estimatedCount: 38,
      },
      status: "Live",
      scheduleMode: "Send now",
      scheduleDate: "",
      scheduleTime: "",
      repeatFrequency: "Daily",
      sendTimeLabel: "On payment success",
      delivered: 38,
      deliveredNote: "today",
      opened: 34,
      createdBy: "Ajinkya Veer",
      createdAt: "08 Nov, 1:10 PM",
      lastEdited: "14 Dec, 5:30 PM",
      createdAtMs: now - 11 * DAY_MS,
    },
    {
      id: "ntf-1005",
      title: "Request accepted",
      message: "{name} accepted your request. Start a respectful conversation now.",
      type: "Automatic",
      triggerEvent: "On acceptance",
      targetScreen: "Matches",
      channels: ["Push", "In-app list"],
      audience: {
        scope: "All members",
        plan: "All plans",
        planStatus: "Any status",
        city: "All cities",
        customLabel: "Request sender",
        estimatedCount: 457,
      },
      status: "Live",
      scheduleMode: "Send now",
      scheduleDate: "",
      scheduleTime: "",
      repeatFrequency: "Daily",
      sendTimeLabel: "On acceptance",
      delivered: 457,
      deliveredNote: "today",
      opened: 431,
      createdBy: "Shantanu Gagare",
      createdAt: "05 Nov, 9:45 AM",
      lastEdited: "12 Dec, 4:05 PM",
      createdAtMs: now - 13 * DAY_MS,
    },
    {
      id: "ntf-1006",
      title: "Complete your profile",
      message:
        "Add 3 clear photos and family details to get up to 3x more matching requests.",
      type: "Broadcast",
      triggerEvent: "",
      targetScreen: "Profile",
      channels: ["Push"],
      audience: {
        scope: "Segment",
        plan: "All plans",
        planStatus: "Any status",
        city: "All cities",
        customLabel: "Profile below 50%",
        estimatedCount: 2810,
      },
      status: "Sent",
      scheduleMode: "Send now",
      scheduleDate: "",
      scheduleTime: "",
      repeatFrequency: "Weekly",
      sendTimeLabel: "10 Dec, 7:30 PM",
      delivered: 2810,
      deliveredNote: "",
      opened: 1120,
      createdBy: "Poorva Pande",
      createdAt: "09 Dec, 2:00 PM",
      lastEdited: "10 Dec, 7:00 PM",
      createdAtMs: now - 15 * DAY_MS,
    },
    {
      id: "ntf-1007",
      title: "Verify your PAN card",
      message:
        "Upload your PAN card to earn the ID Verified badge in under 2 minutes.",
      type: "Broadcast",
      triggerEvent: "",
      targetScreen: "Verification",
      channels: ["Push", "In-app list"],
      audience: {
        scope: "Segment",
        plan: "All plans",
        planStatus: "Any status",
        city: "All cities",
        customLabel: "ID not verified",
        estimatedCount: 1640,
      },
      status: "Draft",
      scheduleMode: "Schedule",
      scheduleDate: "",
      scheduleTime: "",
      repeatFrequency: "Weekly",
      sendTimeLabel: "Not scheduled",
      delivered: 0,
      deliveredNote: "Not sent yet",
      opened: 0,
      createdBy: "Tanmay Kalbhor",
      createdAt: "04 Dec, 6:10 PM",
      lastEdited: "06 Dec, 11:25 AM",
      createdAtMs: now - 21 * DAY_MS,
    },
    {
      id: "ntf-1008",
      title: "New matches this week",
      message:
        "12 new profiles match your partner preferences in Pune and Mumbai.",
      type: "Broadcast",
      triggerEvent: "",
      targetScreen: "Matches",
      channels: ["Push"],
      audience: {
        scope: "Segment",
        plan: "Gold",
        planStatus: "Active",
        city: "Pune",
        customLabel: "All paid members",
        estimatedCount: 1930,
      },
      status: "Sent",
      scheduleMode: "Repeat",
      scheduleDate: "2026-12-01",
      scheduleTime: "09:00",
      repeatFrequency: "Weekly",
      sendTimeLabel: "01 Dec, 9:00 AM",
      delivered: 1930,
      deliveredNote: "",
      opened: 1060,
      createdBy: "Poorva Pande",
      createdAt: "29 Nov, 12:30 PM",
      lastEdited: "01 Dec, 8:50 AM",
      createdAtMs: now - 24 * DAY_MS,
    },
    {
      id: "ntf-1009",
      title: "Year-end upgrade bonus",
      message:
        "Renew Silver or Gold this week and get 1 extra month of profile boost included.",
      type: "Broadcast",
      triggerEvent: "",
      targetScreen: "Upgrade Plan",
      channels: ["Push", "WhatsApp"],
      audience: {
        scope: "Segment",
        plan: "Silver",
        planStatus: "Expired",
        city: "All cities",
        customLabel: "Expired Silver members",
        estimatedCount: 740,
      },
      status: "Draft",
      scheduleMode: "Schedule",
      scheduleDate: "2026-12-29",
      scheduleTime: "11:00",
      repeatFrequency: "Monthly",
      sendTimeLabel: "Not scheduled",
      delivered: 0,
      deliveredNote: "Not sent yet",
      opened: 0,
      createdBy: "Tanmay Kalbhor",
      createdAt: "22 Dec, 5:15 PM",
      lastEdited: "22 Dec, 5:15 PM",
      createdAtMs: now - 3 * DAY_MS,
    },
    {
      id: "ntf-1010",
      title: "Diwali festival greeting",
      message:
        "Wishing you and your family a joyful Diwali from Maratha Saathi.",
      type: "Broadcast",
      triggerEvent: "",
      targetScreen: "Home",
      channels: ["Push", "In-app list"],
      audience: {
        scope: "All members",
        plan: "All plans",
        planStatus: "Any status",
        city: "All cities",
        customLabel: "All members",
        estimatedCount: 12480,
      },
      status: "Sent",
      scheduleMode: "Send now",
      scheduleDate: "",
      scheduleTime: "",
      repeatFrequency: "Monthly",
      sendTimeLabel: "08 Nov, 9:00 AM",
      delivered: 12480,
      deliveredNote: "",
      opened: 5840,
      createdBy: "Tanmay Kalbhor",
      createdAt: "07 Nov, 4:00 PM",
      lastEdited: "08 Nov, 8:45 AM",
      createdAtMs: now - 47 * DAY_MS,
    },
  ];
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationRecord[]>(
    () => buildInitialNotifications()
  );

  const createNotification = (input: NotificationInput): NotificationRecord => {
    const stamp = formatNowShort();
    const record: NotificationRecord = {
      ...input,
      id: `ntf-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 4)}`,
      createdBy: "Tanmay Kalbhor",
      createdAt: stamp,
      lastEdited: stamp,
      createdAtMs: Date.now(),
    };
    setNotifications((prev) => [record, ...prev]);
    return record;
  };

  const updateNotification = (id: string, input: NotificationInput) => {
    const stamp = formatNowShort();
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...input,
              lastEdited: stamp,
            }
          : item
      )
    );
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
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