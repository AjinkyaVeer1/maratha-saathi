import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMembers } from "../context/MembersContext";
import {
  type AudienceScope,
  type NotificationChannel,
  type NotificationRecord,
  type NotificationStatus,
  type NotificationType,
  type RepeatFrequency,
  type ScheduleMode,
  useNotifications,
} from "../context/NotificationsContext";
import "../styles/notifications.css";

type StatusTabKey = "All" | "Sent" | "Scheduled" | "Draft" | "Automatic";
type DateRangeKey = "All time" | "Last 7 days" | "Last 30 days" | "Last 90 days";
type DropdownKey = "type" | "channel" | "range";

const CHANNEL_OPTIONS: readonly NotificationChannel[] = [
  "Push",
  "In-app list",
  "SMS",
  "WhatsApp",
];

const SCREEN_OPTIONS = [
  "Upgrade Plan",
  "Matches",
  "Requests",
  "Profile",
  "Verification",
  "Home",
] as const;

const TRIGGER_OPTIONS = [
  "On every request",
  "On payment success",
  "On acceptance",
  "On ID approval",
  "On profile incomplete",
] as const;

const CITY_OPTIONS = [
  "All cities",
  "Pune",
  "Mumbai",
  "Kolhapur",
  "Nashik",
  "Nagpur",
  "Satara",
  "Chh. Sambhajinagar",
] as const;

const DATE_RANGE_OPTIONS: readonly DateRangeKey[] = [
  "Last 30 days",
  "Last 7 days",
  "Last 90 days",
  "All time",
];

const SCHEDULE_MODES: readonly ScheduleMode[] = [
  "Send now",
  "Schedule",
  "Repeat",
];

function getStatusBadgeClass(status: NotificationStatus): string {
  if (status === "Sent" || status === "Live") {
    return "ntf-badge ntf-badge-green";
  }
  if (status === "Scheduled") return "ntf-badge ntf-badge-amber";
  return "ntf-badge ntf-badge-gray";
}

function formatChannelSummary(channels: NotificationChannel[]): string {
  if (channels.length === 0) return "--";
  return channels
    .map((ch) => (ch === "In-app list" ? "In-app" : ch))
    .join(" + ");
}

function estimateAudienceCount(params: {
  scope: AudienceScope;
  plan: "All plans" | "Gold" | "Silver" | "Free";
  planStatus: "Any status" | "Active" | "Expiring in 7 days" | "Expired";
  city: string;
}): number {
  if (params.scope === "Individual") return 1;

  let base = 12480;
  if (params.plan === "Gold") base = 1840;
  else if (params.plan === "Silver") base = 2620;
  else if (params.plan === "Free") base = 8020;

  if (params.planStatus === "Expiring in 7 days") {
    base = Math.round(base * 0.052);
  } else if (params.planStatus === "Expired") {
    base = Math.round(base * 0.28);
  } else if (params.planStatus === "Active") {
    base = Math.round(base * 0.72);
  }

  if (params.city !== "All cities") {
    base = Math.max(12, Math.round(base * 0.34));
  }

  return Math.max(1, base);
}

function buildAudienceSummary(params: {
  scope: AudienceScope;
  plan: "All plans" | "Gold" | "Silver" | "Free";
  planStatus: "Any status" | "Active" | "Expiring in 7 days" | "Expired";
  city: string;
}): string {
  if (params.scope === "All members") return "All members";
  if (params.scope === "Individual") return "Selected member";

  const parts: string[] = [];
  parts.push(params.plan === "All plans" ? "All plans" : params.plan);
  if (params.planStatus !== "Any status") {
    parts.push(params.planStatus.toLowerCase());
  }
  if (params.city !== "All cities") {
    parts.push(params.city);
  }
  return parts.join(", ");
}

function formatScheduleLabel(
  mode: ScheduleMode,
  date: string,
  time: string,
  repeat: RepeatFrequency
): string {
  if (mode === "Send now") return "Immediate";
  if (!date && !time) return "Not scheduled";

  const formattedDate = date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    : "Scheduled";

  let formattedTime = time;
  if (time && time.includes(":")) {
    const [hh, mm] = time.split(":");
    const hour = Number.parseInt(hh, 10);
    if (Number.isFinite(hour)) {
      const period = hour >= 12 ? "PM" : "AM";
      const h12 = hour % 12 === 0 ? 12 : hour % 12;
      formattedTime = `${h12}:${mm} ${period}`;
    }
  }

  const base = formattedTime
    ? `${formattedDate}, ${formattedTime}`
    : formattedDate;
  return mode === "Repeat" ? `${base} (${repeat})` : base;
}

function buildPagination(
  current: number,
  total: number
): Array<number | "..."> {
  if (total <= 6) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  if (current <= 3) {
    return [1, 2, 3, 4, "...", total];
  }
  if (current >= total - 2) {
    return [1, "...", total - 3, total - 2, total - 1, total];
  }
  return [1, "...", current - 1, current, current + 1, "...", total];
}

interface FilterDropdownProps {
  label: string;
  value: string;
  options: readonly string[];
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (nextValue: string) => void;
}

function FilterDropdown({
  label,
  value,
  options,
  isOpen,
  onToggle,
  onSelect,
}: FilterDropdownProps) {
  return (
    <div className="ntf-dropdown">
      <button
        type="button"
        className={`ntf-dropdown-trigger${isOpen ? " open" : ""}${
          value !== "All" && value !== "All time" ? " selected" : ""
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <span>
          {label}: {value}
        </span>
        <svg
          width={13}
          height={13}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {isOpen ? (
            <path d="M18 15l-6-6-6 6" />
          ) : (
            <path d="M6 9l6 6 6-6" />
          )}
        </svg>
      </button>

      {isOpen ? (
        <div className="ntf-dropdown-menu" role="listbox" aria-label={label}>
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={value === option}
              className={`ntf-dropdown-option${
                value === option ? " active" : ""
              }`}
              onClick={() => onSelect(option)}
            >
              {option}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

interface DeleteModalProps {
  title: string;
  onCancel: () => void;
  onConfirm: () => void;
}

function DeleteModal({ title, onCancel, onConfirm }: DeleteModalProps) {
  return (
    <div className="ntf-modal-backdrop" onClick={onCancel}>
      <div className="ntf-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="ntf-modal-title">Delete notification?</h3>
        <p className="ntf-modal-text">
          <strong>{title}</strong> will be removed from the notifications list.
          Messages already delivered stay in members&apos; in-app list.
        </p>
        <div className="ntf-modal-actions">
          <button
            type="button"
            className="ntf-btn-outline"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="ntf-btn-danger-solid"
            onClick={onConfirm}
          >
            Delete notification
          </button>
        </div>
      </div>
    </div>
  );
}

interface NotificationEditorProps {
  existing?: NotificationRecord;
  initialReadOnly: boolean;
  onToast: (message: string) => void;
}

function NotificationEditor({
  existing,
  initialReadOnly,
  onToast,
}: NotificationEditorProps) {
  const navigate = useNavigate();
  const { addActivity } = useMembers();
  const { createNotification, updateNotification, deleteNotification } =
    useNotifications();

  const adminName = localStorage.getItem("ms_admin_name") || "Admin";

  const [readOnly, setReadOnly] = useState(
    existing ? initialReadOnly : false
  );
  const [title, setTitle] = useState(existing?.title ?? "");
  const [message, setMessage] = useState(existing?.message ?? "");
  const [type, setType] = useState<NotificationType>(
    existing?.type ?? "Broadcast"
  );
  const [triggerEvent, setTriggerEvent] = useState(
    existing?.triggerEvent || TRIGGER_OPTIONS[0]
  );
  const [targetScreen, setTargetScreen] = useState(
    existing?.targetScreen ?? "Upgrade Plan"
  );
  const [channels, setChannels] = useState<NotificationChannel[]>(
    existing ? [...existing.channels] : ["Push", "In-app list"]
  );
  const [scope, setScope] = useState<AudienceScope>(
    existing?.audience.scope ?? "Segment"
  );
  const [plan, setPlan] = useState<"All plans" | "Gold" | "Silver" | "Free">(
    existing?.audience.plan ?? "Gold"
  );
  const [planStatus, setPlanStatus] = useState<
    "Any status" | "Active" | "Expiring in 7 days" | "Expired"
  >(existing?.audience.planStatus ?? "Expiring in 7 days");
  const [city, setCity] = useState(existing?.audience.city ?? "All cities");
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>(
    existing?.scheduleMode ?? "Schedule"
  );
  const [scheduleDate, setScheduleDate] = useState(
    existing?.scheduleDate ?? "2026-12-27"
  );
  const [scheduleTime, setScheduleTime] = useState(
    existing?.scheduleTime ?? "18:00"
  );
  const [repeatFrequency, setRepeatFrequency] = useState<RepeatFrequency>(
    existing?.repeatFrequency ?? "Weekly"
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const estimatedAudience = useMemo(
    () =>
      estimateAudienceCount({
        scope,
        plan,
        planStatus,
        city,
      }),
    [scope, plan, planStatus, city]
  );

  const toggleChannel = (channel: NotificationChannel) => {
    if (readOnly) return;
    setChannels((prev) =>
      prev.includes(channel)
        ? prev.filter((item) => item !== channel)
        : [...prev, channel]
    );
    setError(null);
  };

  const buildPayload = (nextStatus: NotificationStatus) => {
    const isAuto = type === "Automatic";
    const sendTimeLabel = isAuto
      ? triggerEvent
      : nextStatus === "Draft"
        ? "Not scheduled"
        : formatScheduleLabel(
            scheduleMode,
            scheduleDate,
            scheduleTime,
            repeatFrequency
          );

    const delivered =
      existing && existing.delivered > 0
        ? existing.delivered
        : nextStatus === "Sent"
          ? estimatedAudience
          : 0;

    return {
      title: title.trim(),
      message: message.trim(),
      type,
      triggerEvent: isAuto ? triggerEvent : "",
      targetScreen,
      channels,
      audience: {
        scope,
        plan,
        planStatus,
        city,
        customLabel: isAuto
          ? existing?.audience.customLabel || "Triggered member"
          : buildAudienceSummary({ scope, plan, planStatus, city }),
        estimatedCount: estimatedAudience,
      },
      status: nextStatus,
      scheduleMode,
      scheduleDate: scheduleMode === "Send now" ? "" : scheduleDate,
      scheduleTime: scheduleMode === "Send now" ? "" : scheduleTime,
      repeatFrequency,
      sendTimeLabel,
      delivered,
      deliveredNote:
        delivered > 0
          ? existing?.deliveredNote ?? ""
          : nextStatus === "Draft" || nextStatus === "Scheduled"
            ? "Not sent yet"
            : "",
      opened: existing?.opened ?? 0,
    };
  };

  const handleSave = async (asDraft: boolean) => {
    if (!title.trim()) {
      setError("Please enter a notification title.");
      return;
    }
    if (!message.trim()) {
      setError("Please enter a notification message.");
      return;
    }
    if (channels.length === 0) {
      setError("Select at least one delivery channel.");
      return;
    }
    if (
      !asDraft &&
      type === "Broadcast" &&
      scheduleMode !== "Send now" &&
      (!scheduleDate || !scheduleTime)
    ) {
      setError("Please select both a date and time to schedule.");
      return;
    }

    const nextStatus: NotificationStatus = asDraft
      ? "Draft"
      : type === "Automatic"
        ? "Live"
        : scheduleMode === "Send now"
          ? "Sent"
          : "Scheduled";

    const payload = buildPayload(nextStatus);
    setSaving(true);
    setError(null);

    try {
      if (existing) {
        await updateNotification(existing.id, payload);
        addActivity({
          actorName: payload.title,
          actorId: existing.id,
          actionText: `Notification updated (${nextStatus})`,
          tone:
            nextStatus === "Sent" || nextStatus === "Live"
              ? "green"
              : "yellow",
        });
        onToast(asDraft ? "Draft saved" : "Notification changes saved");
      } else {
        const created = await createNotification(payload);
        if (!created) {
          setError("Could not save notification. Please try again.");
          return;
        }
        addActivity({
          actorName: payload.title,
          actorId: created.id,
          actionText: asDraft
            ? "Notification draft created"
            : `Notification created (${nextStatus})`,
          tone:
            nextStatus === "Sent" || nextStatus === "Live"
              ? "green"
              : "orange",
        });
        onToast(
          asDraft ? "Draft created" : `Notification saved as ${nextStatus}`
        );
      }

      navigate("/notifications");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!existing) return;
    await deleteNotification(existing.id);
    addActivity({
      actorName: existing.title,
      actorId: existing.id,
      actionText: "Notification deleted by admin",
      tone: "red",
    });
    setDeleteOpen(false);
    onToast("Notification deleted");
    navigate("/notifications");
  };

  const displayStatus: NotificationStatus =
    existing?.status ?? (type === "Automatic" ? "Live" : "Draft");

  const previewTime =
    type === "Automatic"
      ? triggerEvent
      : scheduleMode === "Send now"
        ? "Just now"
        : formatScheduleLabel(
            scheduleMode,
            scheduleDate,
            scheduleTime,
            repeatFrequency
          );

  return (
    <div className="ntf-wrap">
      <button
        type="button"
        className="ntf-back-btn"
        onClick={() => navigate("/notifications")}
      >
        <svg
          width={16}
          height={16}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
        <span>
          Notifications / {existing ? existing.title : "New notification"}
        </span>
      </button>

      <div className="ntf-editor-header">
        <div className="ntf-editor-title-wrap">
          <h2 className="ntf-editor-title">
            {title.trim() || "Untitled notification"}
          </h2>
          <span className={getStatusBadgeClass(displayStatus)}>
            {displayStatus}
          </span>
        </div>

        <div className="ntf-editor-actions">
          {existing ? (
            <div className="ntf-segmented" role="group" aria-label="View mode">
              <button
                type="button"
                className={`ntf-seg-btn${readOnly ? " active" : ""}`}
                onClick={() => setReadOnly(true)}
              >
                Read
              </button>
              <button
                type="button"
                className={`ntf-seg-btn${!readOnly ? " active" : ""}`}
                onClick={() => setReadOnly(false)}
              >
                Edit
              </button>
            </div>
          ) : null}

          {existing ? (
            <button
              type="button"
              className="ntf-btn-outline danger"
              disabled={saving}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </button>
          ) : null}

          {!readOnly ? (
            <>
              <button
                type="button"
                className="ntf-btn-outline"
                disabled={saving}
                onClick={() => {
                  void handleSave(true);
                }}
              >
                Save draft
              </button>
              <button
                type="button"
                className="ntf-btn-primary"
                disabled={saving}
                onClick={() => {
                  void handleSave(false);
                }}
              >
                {saving
                  ? "Saving..."
                  : existing
                    ? "Save changes"
                    : "Save notification"}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {error ? <p className="ntf-error-text">{error}</p> : null}

      <div className="ntf-editor-grid">
        <div className="ntf-editor-main">
          <div className="ntf-card">
            <h3 className="ntf-section-title">Message</h3>

            <div className="ntf-field">
              <label htmlFor="ntf-title" className="ntf-label">
                Title
              </label>
              <input
                id="ntf-title"
                type="text"
                maxLength={45}
                className="ntf-input"
                placeholder="e.g. Gold plan renewal reminder"
                disabled={readOnly}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
              />
              <span className="ntf-hint">
                Shown in bold on lock screen and Notification list.{" "}
                {title.length} / 45 characters max.
              </span>
            </div>

            <div className="ntf-field">
              <label htmlFor="ntf-message" className="ntf-label">
                Message
              </label>
              <textarea
                id="ntf-message"
                maxLength={180}
                className="ntf-textarea"
                placeholder="Write a clear message for members..."
                disabled={readOnly}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setError(null);
                }}
              />
              <span className="ntf-hint">{message.length} / 180 characters</span>
            </div>

            <div className="ntf-two-col">
              <div className="ntf-field">
                <label htmlFor="ntf-type" className="ntf-label">
                  Type
                </label>
                <select
                  id="ntf-type"
                  className="ntf-select"
                  disabled={readOnly}
                  value={type}
                  onChange={(e) => setType(e.target.value as NotificationType)}
                >
                  <option value="Broadcast">Broadcast</option>
                  <option value="Automatic">Automatic</option>
                </select>
              </div>

              <div className="ntf-field">
                <label htmlFor="ntf-screen" className="ntf-label">
                  Opens screen on tap
                </label>
                <select
                  id="ntf-screen"
                  className="ntf-select"
                  disabled={readOnly}
                  value={targetScreen}
                  onChange={(e) => setTargetScreen(e.target.value)}
                >
                  {SCREEN_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ntf-field">
              <span className="ntf-label">Channels</span>
              <div className="ntf-chip-group">
                {CHANNEL_OPTIONS.map((channel) => {
                  const checked = channels.includes(channel);
                  return (
                    <button
                      key={channel}
                      type="button"
                      disabled={readOnly}
                      className={`ntf-check-chip${checked ? " checked" : ""}`}
                      onClick={() => toggleChannel(channel)}
                    >
                      <span className="ntf-check-box" aria-hidden="true">
                        {checked ? "✓" : ""}
                      </span>
                      <span>{channel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="ntf-card">
            <h3 className="ntf-section-title">Audience</h3>

            {type === "Automatic" ? (
              <div className="ntf-field">
                <label htmlFor="ntf-trigger" className="ntf-label">
                  Trigger event
                </label>
                <select
                  id="ntf-trigger"
                  className="ntf-select"
                  disabled={readOnly}
                  value={triggerEvent}
                  onChange={(e) => setTriggerEvent(e.target.value)}
                >
                  {TRIGGER_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="ntf-two-col">
              <div className="ntf-field">
                <label htmlFor="ntf-scope" className="ntf-label">
                  Send to
                </label>
                <select
                  id="ntf-scope"
                  className="ntf-select"
                  disabled={readOnly}
                  value={scope}
                  onChange={(e) => setScope(e.target.value as AudienceScope)}
                >
                  <option value="Segment">Segment</option>
                  <option value="All members">All members</option>
                  <option value="Individual">Individual</option>
                </select>
              </div>

              <div className="ntf-field">
                <label htmlFor="ntf-plan" className="ntf-label">
                  Plan
                </label>
                <select
                  id="ntf-plan"
                  className="ntf-select"
                  disabled={readOnly || scope !== "Segment"}
                  value={plan}
                  onChange={(e) =>
                    setPlan(
                      e.target.value as "All plans" | "Gold" | "Silver" | "Free"
                    )
                  }
                >
                  <option value="All plans">All plans</option>
                  <option value="Gold">Gold</option>
                  <option value="Silver">Silver</option>
                  <option value="Free">Free</option>
                </select>
              </div>

              <div className="ntf-field">
                <label htmlFor="ntf-plan-status" className="ntf-label">
                  Plan status
                </label>
                <select
                  id="ntf-plan-status"
                  className="ntf-select"
                  disabled={readOnly || scope !== "Segment"}
                  value={planStatus}
                  onChange={(e) =>
                    setPlanStatus(
                      e.target.value as
                        | "Any status"
                        | "Active"
                        | "Expiring in 7 days"
                        | "Expired"
                    )
                  }
                >
                  <option value="Any status">Any status</option>
                  <option value="Active">Active</option>
                  <option value="Expiring in 7 days">Expiring in 7 days</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>

              <div className="ntf-field">
                <label htmlFor="ntf-city" className="ntf-label">
                  City
                </label>
                <select
                  id="ntf-city"
                  className="ntf-select"
                  disabled={readOnly || scope === "Individual"}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                >
                  {CITY_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="ntf-callout">
              Estimated audience:{" "}
              <strong>{estimatedAudience.toLocaleString("en-IN")} members</strong>{" "}
              — members who turned off push are skipped.
            </div>
          </div>

          {type === "Broadcast" ? (
            <div className="ntf-card">
              <h3 className="ntf-section-title">Schedule</h3>

              <div className="ntf-field">
                <div className="ntf-chip-group">
                  {SCHEDULE_MODES.map((mode) => {
                    const checked = scheduleMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        disabled={readOnly}
                        className={`ntf-check-chip${checked ? " checked" : ""}`}
                        onClick={() => {
                          setScheduleMode(mode);
                          setError(null);
                        }}
                      >
                        <span className="ntf-check-box" aria-hidden="true">
                          {checked ? "✓" : ""}
                        </span>
                        <span>{mode}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {scheduleMode !== "Send now" ? (
                <div className="ntf-two-col">
                  <div className="ntf-field">
                    <label htmlFor="ntf-date" className="ntf-label">
                      Date
                    </label>
                    <input
                      id="ntf-date"
                      type="date"
                      className="ntf-input"
                      disabled={readOnly}
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                    />
                  </div>
                  <div className="ntf-field">
                    <label htmlFor="ntf-time" className="ntf-label">
                      Time
                    </label>
                    <input
                      id="ntf-time"
                      type="time"
                      className="ntf-input"
                      disabled={readOnly}
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                    />
                  </div>
                </div>
              ) : null}

              {scheduleMode === "Repeat" ? (
                <div className="ntf-field">
                  <label htmlFor="ntf-repeat" className="ntf-label">
                    Repeat frequency
                  </label>
                  <select
                    id="ntf-repeat"
                    className="ntf-select"
                    disabled={readOnly}
                    value={repeatFrequency}
                    onChange={(e) =>
                      setRepeatFrequency(e.target.value as RepeatFrequency)
                    }
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
              ) : null}

              <span className="ntf-hint">
                Time zone: India Standard Time. Messages are not sent between
                10 PM and 8 AM.
              </span>
            </div>
          ) : null}
        </div>

        <div className="ntf-editor-side">
          <div className="ntf-card">
            <h3 className="ntf-section-title">Preview</h3>
            <div className="ntf-phone-frame">
              <div className="ntf-phone-bar">In-app &bull; Notification</div>
              <div className="ntf-phone-notif">
                <span className="ntf-phone-icon" aria-hidden="true">
                  <svg
                    width={14}
                    height={14}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </span>
                <div className="ntf-phone-copy">
                  <p className="ntf-phone-title">
                    {title.trim() || "Notification title"}
                  </p>
                  <p className="ntf-phone-msg">
                    {message.trim() ||
                      "Your notification copy preview appears here."}
                  </p>
                  <p className="ntf-phone-time">{previewTime}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="ntf-card">
            <h3 className="ntf-section-title">Details</h3>
            <div className="ntf-detail-list">
              <div className="ntf-detail-row">
                <span className="ntf-detail-label">Status</span>
                <span className={getStatusBadgeClass(displayStatus)}>
                  {displayStatus}
                </span>
              </div>
              <div className="ntf-detail-row">
                <span className="ntf-detail-label">Created by</span>
                <span className="ntf-detail-value">
                  {existing?.createdBy ?? adminName}
                </span>
              </div>
              <div className="ntf-detail-row">
                <span className="ntf-detail-label">Created</span>
                <span className="ntf-detail-value">
                  {existing?.createdAt ?? "Not saved yet"}
                </span>
              </div>
              <div className="ntf-detail-row">
                <span className="ntf-detail-label">Last edited</span>
                <span className="ntf-detail-value">
                  {existing?.lastEdited ?? "--"}
                </span>
              </div>
              <div className="ntf-detail-row">
                <span className="ntf-detail-label">Delivered</span>
                <span className="ntf-detail-value">
                  {existing && existing.delivered > 0
                    ? `${existing.delivered.toLocaleString("en-IN")}${
                        existing.deliveredNote ? ` ${existing.deliveredNote}` : ""
                      }`
                    : "Not sent yet"}
                </span>
              </div>
            </div>
          </div>

          {existing ? (
            <div className="ntf-card ntf-danger-card">
              <h3 className="ntf-danger-title">Delete notification</h3>
              <p className="ntf-danger-text">
                Removes this message from the admin queue. Messages already
                delivered remain visible in members&apos; Notification screen.
              </p>
              <button
                type="button"
                className="ntf-btn-outline danger"
                disabled={saving}
                onClick={() => setDeleteOpen(true)}
              >
                Delete notification
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {deleteOpen && existing ? (
        <DeleteModal
          title={existing.title}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      ) : null}
    </div>
  );
}

interface NotificationsProps {
  mode?: "list" | "new" | "detail";
}

export function Notifications({ mode = "list" }: NotificationsProps) {
  const { notificationId } = useParams<{ notificationId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addActivity } = useMembers();
  const { notifications, loading, error, deleteNotification } =
    useNotifications();

  const controlsRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [channelFilter, setChannelFilter] = useState<string>("All");
  const [rangeFilter, setRangeFilter] = useState<DateRangeKey>("All time");
  const [activeTab, setActiveTab] = useState<StatusTabKey>("All");
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [pendingDelete, setPendingDelete] =
    useState<NotificationRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        controlsRef.current &&
        !controlsRef.current.contains(event.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
        setPendingDelete(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const counts = useMemo(() => {
    let sent = 0;
    let scheduled = 0;
    let draft = 0;
    let automatic = 0;
    let totalDelivered = 0;
    let totalOpened = 0;
    let nextScheduled = "None queued";

    notifications.forEach((item) => {
      if (item.status === "Sent") sent += 1;
      if (item.status === "Scheduled") {
        scheduled += 1;
        if (nextScheduled === "None queued") nextScheduled = item.sendTimeLabel;
      }
      if (item.status === "Draft") draft += 1;
      if (item.type === "Automatic") automatic += 1;
      totalDelivered += item.delivered;
      totalOpened += item.opened;
    });

    const openRate =
      totalDelivered > 0 ? Math.round((totalOpened / totalDelivered) * 100) : 0;

    return {
      All: notifications.length,
      Sent: sent,
      Scheduled: scheduled,
      Draft: draft,
      Automatic: automatic,
      totalDelivered,
      openRate,
      nextScheduled,
    };
  }, [notifications]);

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    return notifications.filter((item) => {
      if (activeTab === "Automatic" && item.type !== "Automatic") return false;
      if (
        activeTab !== "All" &&
        activeTab !== "Automatic" &&
        item.status !== activeTab
      ) {
        return false;
      }
      if (typeFilter !== "All" && item.type !== typeFilter) return false;
      if (
        channelFilter !== "All" &&
        !item.channels.some((ch) =>
          ch.toLowerCase().includes(channelFilter.toLowerCase())
        )
      ) {
        return false;
      }
      if (rangeFilter !== "All time") {
        const limitDays =
          rangeFilter === "Last 7 days"
            ? 7
            : rangeFilter === "Last 30 days"
              ? 30
              : 90;
        if (now - item.createdAtMs > limitDays * dayMs) return false;
      }
      if (query) {
        const matches =
          item.title.toLowerCase().includes(query) ||
          item.message.toLowerCase().includes(query) ||
          item.audience.customLabel.toLowerCase().includes(query);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    notifications,
    activeTab,
    typeFilter,
    channelFilter,
    rangeFilter,
    searchQuery,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, safePage, pageSize]);

  if (mode === "new") {
    return (
      <>
        <NotificationEditor
          key="new-notification"
          initialReadOnly={false}
          onToast={setToast}
        />
        {toast ? <div className="ntf-toast">{toast}</div> : null}
      </>
    );
  }

  if (mode === "detail" || notificationId) {
    const selected = notifications.find((item) => item.id === notificationId);
    if (!selected) {
      return (
        <div className="ntf-wrap">
          <button
            type="button"
            className="ntf-back-btn"
            onClick={() => navigate("/notifications")}
          >
            <svg
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
            <span>Notifications</span>
          </button>
          <div className="ntf-card">
            {loading ? "Loading notification..." : "Notification not found."}
          </div>
        </div>
      );
    }

    const startReadOnly = searchParams.get("view") === "read";
    return (
      <>
        <NotificationEditor
          key={`${selected.id}-${startReadOnly ? "read" : "edit"}`}
          existing={selected}
          initialReadOnly={startReadOnly}
          onToast={setToast}
        />
        {toast ? <div className="ntf-toast">{toast}</div> : null}
      </>
    );
  }

  const startIndex =
    filteredRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, filteredRows.length);

  const tabItems: ReadonlyArray<{ key: StatusTabKey; label: string }> = [
    { key: "All", label: `All ${counts.All}` },
    { key: "Sent", label: `Sent ${counts.Sent}` },
    { key: "Scheduled", label: `Scheduled ${counts.Scheduled}` },
    { key: "Draft", label: `Draft ${counts.Draft}` },
    { key: "Automatic", label: `Automatic ${counts.Automatic}` },
  ];

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteNotification(pendingDelete.id);
    addActivity({
      actorName: pendingDelete.title,
      actorId: pendingDelete.id,
      actionText: "Notification deleted by admin",
      tone: "red",
    });
    setPendingDelete(null);
    setToast("Notification deleted");
  };

  return (
    <div className="ntf-wrap">
      <div className="ntf-page-head">
        <p className="ntf-page-subtitle">
          Broadcasts and automatic messages sent to members by push, in-app, and
          SMS.
        </p>
        <span className="ntf-sample-tag">Live data</span>
      </div>

      {error ? (
        <p className="ntf-error-text" role="alert">
          {error}
        </p>
      ) : null}

      <div className="ntf-kpi-grid">
        <div className="ntf-kpi-card">
          <span className="ntf-kpi-label">Sent campaigns</span>
          <span className="ntf-kpi-value">{counts.Sent}</span>
          <span className="ntf-kpi-sub positive">
            {counts.totalDelivered.toLocaleString("en-IN")} total deliveries
          </span>
        </div>
        <div className="ntf-kpi-card">
          <span className="ntf-kpi-label">Average open rate</span>
          <span className="ntf-kpi-value">{counts.openRate}%</span>
          <span className="ntf-kpi-sub positive">
            Across delivered messages
          </span>
        </div>
        <div className="ntf-kpi-card">
          <span className="ntf-kpi-label">Scheduled</span>
          <span className="ntf-kpi-value">{counts.Scheduled}</span>
          <span className="ntf-kpi-sub">Next: {counts.nextScheduled}</span>
        </div>
        <div className="ntf-kpi-card">
          <span className="ntf-kpi-label">Drafts</span>
          <span className="ntf-kpi-value">{counts.Draft}</span>
          <span className="ntf-kpi-sub">Not sent yet</span>
        </div>
      </div>

      <div className="ntf-card ntf-toolbar-card">
        <div className="ntf-toolbar-top">
          <button
            type="button"
            className="ntf-btn-create"
            onClick={() => navigate("/notifications/new")}
          >
            <span>+ Create notification</span>
          </button>

          <div className="ntf-controls-right" ref={controlsRef}>
            <form
              className="ntf-search-form"
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
              }}
            >
              <input
                type="text"
                className="ntf-search-input"
                placeholder="Search title or message"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                aria-label="Search notifications"
              />
              <button
                type="submit"
                className="ntf-search-btn"
                aria-label="Search"
              >
                <svg
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              </button>
            </form>

            <FilterDropdown
              label="Type"
              value={typeFilter}
              options={["All", "Broadcast", "Automatic"]}
              isOpen={openDropdown === "type"}
              onToggle={() =>
                setOpenDropdown((prev) => (prev === "type" ? null : "type"))
              }
              onSelect={(val) => {
                setTypeFilter(val);
                setOpenDropdown(null);
                setPage(1);
              }}
            />

            <FilterDropdown
              label="Channel"
              value={channelFilter}
              options={["All", "Push", "In-app", "SMS", "WhatsApp"]}
              isOpen={openDropdown === "channel"}
              onToggle={() =>
                setOpenDropdown((prev) =>
                  prev === "channel" ? null : "channel"
                )
              }
              onSelect={(val) => {
                setChannelFilter(val);
                setOpenDropdown(null);
                setPage(1);
              }}
            />

            <FilterDropdown
              label="Range"
              value={rangeFilter}
              options={DATE_RANGE_OPTIONS}
              isOpen={openDropdown === "range"}
              onToggle={() =>
                setOpenDropdown((prev) => (prev === "range" ? null : "range"))
              }
              onSelect={(val) => {
                setRangeFilter(val as DateRangeKey);
                setOpenDropdown(null);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div
          className="ntf-tabs-row"
          role="tablist"
          aria-label="Notification status"
        >
          {tabItems.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`ntf-tab-pill${activeTab === tab.key ? " active" : ""}`}
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ntf-table-card">
        <div className="ntf-table-scroll">
          <table className="ntf-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Channel</th>
                <th>Audience</th>
                <th>Status</th>
                <th>Send time</th>
                <th>Delivered</th>
                <th>Opened</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length > 0 ? (
                pagedRows.map((item) => {
                  const openPct =
                    item.delivered > 0
                      ? Math.round((item.opened / item.delivered) * 100)
                      : 0;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="ntf-title-cell">
                          <span className="ntf-row-title" title={item.title}>
                            {item.title}
                          </span>
                          <span className="ntf-row-sub" title={item.message}>
                            {item.message}
                          </span>
                        </div>
                      </td>
                      <td>
                        {item.type === "Automatic" ? (
                          <span className="ntf-badge ntf-badge-purple">
                            Automatic
                          </span>
                        ) : (
                          "Broadcast"
                        )}
                      </td>
                      <td>{formatChannelSummary(item.channels)}</td>
                      <td>{item.audience.customLabel}</td>
                      <td>
                        <span className={getStatusBadgeClass(item.status)}>
                          {item.status}
                        </span>
                      </td>
                      <td>{item.sendTimeLabel}</td>
                      <td>
                        {item.delivered > 0 ? (
                          <>
                            <span>{item.delivered.toLocaleString("en-IN")}</span>
                            {item.deliveredNote ? (
                              <span className="ntf-muted-sub">
                                {item.deliveredNote}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>
                        {item.opened > 0 ? (
                          <>
                            <span>{item.opened.toLocaleString("en-IN")}</span>
                            <span className="ntf-muted-sub">{openPct}%</span>
                          </>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>
                        <div className="ntf-actions-cell">
                          <button
                            type="button"
                            className="ntf-action-btn"
                            onClick={() =>
                              navigate(`/notifications/${item.id}?view=read`)
                            }
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="ntf-action-btn"
                            onClick={() =>
                              navigate(`/notifications/${item.id}`)
                            }
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ntf-action-btn danger"
                            onClick={() => setPendingDelete(item)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="ntf-empty-row">
                    {loading
                      ? "Loading notifications..."
                      : "No notifications match your search or selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredRows.length > 0 ? (
        <div className="ntf-pagination">
          <span className="ntf-page-summary">
            Showing {startIndex} to {endIndex} of {filteredRows.length}
          </span>
          <div className="ntf-page-right">
            <label className="ntf-rows-label">
              <span>Rows per page:</span>
              <select
                className="ntf-rows-select"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={8}>8</option>
                <option value={12}>12</option>
                <option value={20}>20</option>
              </select>
            </label>

            <div className="ntf-page-controls">
              <button
                type="button"
                className="ntf-page-btn"
                disabled={safePage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
              >
                <svg
                  width={15}
                  height={15}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>

              {buildPagination(safePage, totalPages).map((item, idx) =>
                item === "..." ? (
                  <span key={`ntf-gap-${idx}`} className="ntf-page-ellipsis">
                    ...
                  </span>
                ) : (
                  <button
                    key={`ntf-page-${item}`}
                    type="button"
                    className={`ntf-page-btn${safePage === item ? " active" : ""}`}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                type="button"
                className="ntf-page-btn"
                disabled={safePage === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
              >
                <svg
                  width={15}
                  height={15}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {pendingDelete ? (
        <DeleteModal
          title={pendingDelete.title}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      ) : null}

      {toast ? <div className="ntf-toast">{toast}</div> : null}
    </div>
  );
}
