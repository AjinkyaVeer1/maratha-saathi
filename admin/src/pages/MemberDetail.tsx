import { type ReactNode, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiClient, getApiErrorMessage } from "../api/client";
import {
  type ReportStatus,
  useMembers,
} from "../context/MembersContext";
import type {
  MemberPhotoItem,
  MemberRecord,
  MemberRequestItem,
  PlanType,
  RequestCategory,
  VerificationStatus,
} from "../types/member";
import "../styles/MemberDetail.css";
type ReportPriority = "High" | "Medium" | "Low";
type ActivityTone = "orange" | "red" | "yellow" | "green";

interface MemberReportRecord {
  id: string;
  ticket: string;
  issue: string;
  description: string;
  priority: ReportPriority;
  status: ReportStatus;
}

interface MemberActivityItem {
  id: string;
  title: string;
  timestamp: string;
  tone: ActivityTone;
}

interface MemberSubscriptionRow {
  id: string;
  plan: PlanType;
  amount: string;
  method: string;
  upiReference: string;
  started: string;
  ends: string;
  status: string;
}

type MainTabKey =
  | "personal"
  | "address"
  | "family"
  | "education"
  | "photos"
  | "preferences"
  | "subscription"
  | "requests"
  | "reports"
  | "activity";

const MAIN_TABS: ReadonlyArray<{ key: MainTabKey; label: string }> = [
  { key: "personal", label: "Personal Details" },
  { key: "address", label: "Address" },
  { key: "family", label: "Family" },
  { key: "education", label: "Education & Profession" },
  { key: "photos", label: "Photos" },
  { key: "preferences", label: "Partner Preferences" },
  { key: "subscription", label: "Subscription" },
  { key: "requests", label: "Requests" },
  { key: "reports", label: "Reports" },
  { key: "activity", label: "Activity Log" },
];

const REQUEST_SUBTABS: ReadonlyArray<{
  key: RequestCategory;
  label: string;
  dateCol: string;
}> = [
  { key: "Accepted", label: "Accepted", dateCol: "Accepted" },
  { key: "Received", label: "Received", dateCol: "Received" },
  { key: "Sent", label: "Sent", dateCol: "Sent" },
  { key: "Declined", label: "Declined", dateCol: "Declined" },
];

const REPORT_STATUS_OPTIONS: readonly ReportStatus[] = [
  "In Process",
  "Solved",
  "Escalated",
];

const ROWS_PER_PAGE = 6;

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  chevronLeft: (
    <Icon>
      <path d="M15 18l-6-6 6-6" />
    </Icon>
  ),
  chevronRight: (
    <Icon>
      <path d="M9 18l6-6-6-6" />
    </Icon>
  ),
  close: (
    <Icon>
      <path d="M18 6L6 18M6 6l12 12" />
    </Icon>
  ),
  phone: (
    <Icon>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.34 1.78.65 2.62a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.84.31 1.72.53 2.62.65A2 2 0 0 1 22 16.92z" />
    </Icon>
  ),
  mail: (
    <Icon>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M22 7l-10 6L2 7" />
    </Icon>
  ),
  calendar: (
    <Icon>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </Icon>
  ),
  clock: (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icon>
  ),
  pin: (
    <Icon>
      <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </Icon>
  ),
  users: (
    <Icon>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a3.5 3.5 0 0 1 0 6.75" />
    </Icon>
  ),
  user: (
    <Icon>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </Icon>
  ),
  heart: (
    <Icon>
      <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
    </Icon>
  ),
  drop: (
    <Icon>
      <path d="M12 2.5S6 9.5 6 14a6 6 0 0 0 12 0c0-4.5-6-11.5-6-11.5z" />
    </Icon>
  ),
  smile: (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8M9 9.5h.01M15 9.5h.01" />
    </Icon>
  ),
  ruler: (
    <Icon>
      <path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />
    </Icon>
  ),
  scale: (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 10a4 4 0 0 1 8 0M12 10l1.8-2" />
    </Icon>
  ),
  flame: (
    <Icon>
      <path d="M12 3s5 4.2 5 9a5 5 0 0 1-10 0c0-2.6 1.5-4.7 2.5-5.7 0 2 1.2 2.8 1.2 2.8S12 6.8 12 3z" />
    </Icon>
  ),
  accessibility: (
    <Icon>
      <circle cx="12" cy="5" r="2" />
      <path d="M5 9h14M12 9v5M9 21l3-7 3 7" />
    </Icon>
  ),
  utensils: (
    <Icon>
      <path d="M5 3v7a3 3 0 0 0 6 0V3M8 3v18M18 3v18M15 8a3 3 0 0 1 3-5" />
    </Icon>
  ),
  glasses: (
    <Icon>
      <circle cx="6.5" cy="14" r="3.5" />
      <circle cx="17.5" cy="14" r="3.5" />
      <path d="M10 14h4M3 13l1.5-5M21 13l-1.5-5" />
    </Icon>
  ),
  globe: (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </Icon>
  ),
  building: (
    <Icon>
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3" />
    </Icon>
  ),
  landmark: (
    <Icon>
      <path d="M12 3l9 9-9 9-9-9 9-9z" />
      <path d="M12 9v6M9 12h6" />
    </Icon>
  ),
  map: (
    <Icon>
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14" />
    </Icon>
  ),
  home: (
    <Icon>
      <path d="M3 11l9-8 9 8M5 10v10h14V10" />
    </Icon>
  ),
  rupee: (
    <Icon>
      <path d="M7 5h10M7 9h10M10 5a4 4 0 0 1 0 8H7l7 6" />
    </Icon>
  ),
  network: (
    <Icon>
      <circle cx="12" cy="5" r="2.2" />
      <circle cx="6" cy="18" r="2.2" />
      <circle cx="18" cy="18" r="2.2" />
      <path d="M12 7.2V12M12 12l-5 4M12 12l5 4" />
    </Icon>
  ),
  gradCap: (
    <Icon>
      <path d="M2 10l10-5 10 5-10 5-10-5z" />
      <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
    </Icon>
  ),
  briefcase: (
    <Icon>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
    </Icon>
  ),
  imagePlaceholder: (
    <svg
      width={40}
      height={40}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  ),
};

interface InfoItemProps {
  icon: ReactNode;
  label: string;
  value: string;
}

function InfoItem({ icon, label, value }: InfoItemProps) {
  return (
    <div className="md-info-item">
      <div className="md-info-icon">{icon}</div>
      <div className="md-info-text">
        <span className="md-info-label">{label}</span>
        <span className="md-info-value">{value || "Not specified"}</span>
      </div>
    </div>
  );
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getPlanBadgeClass(plan: PlanType): string {
  if (plan === "Gold") return "md-badge md-badge-gold";
  if (plan === "Silver") return "md-badge md-badge-silver";
  return "md-badge md-badge-free";
}

function getVerificationBadge(status: VerificationStatus): {
  label: string;
  className: string;
} {
  if (status === "Verified") {
    return { label: "ID Verified", className: "md-badge md-badge-green" };
  }
  if (status === "Pending") {
    return { label: "ID Pending", className: "md-badge md-badge-amber" };
  }
  return { label: "Not Submitted", className: "md-badge md-badge-red" };
}

function getPriorityBadgeClass(priority: ReportPriority): string {
  if (priority === "High") return "md-badge md-badge-red";
  if (priority === "Medium") return "md-badge md-badge-amber";
  return "md-badge md-badge-blue";
}

function getReportStatusBadgeClass(status: ReportStatus): string {
  if (status === "Solved") return "md-badge md-badge-green";
  if (status === "In Process") return "md-badge md-badge-amber";
  return "md-badge md-badge-red";
}

function safeJsonObject(raw: unknown): Record<string, unknown> {
  if (typeof raw !== "string" || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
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

interface MemberDetailViewProps {
  member: MemberRecord;
  allMembers: MemberRecord[];
  onRefreshMembers: () => Promise<void>;
}

function MemberDetailView({
  member,
  allMembers,
  onRefreshMembers,
}: MemberDetailViewProps) {
  const navigate = useNavigate();
  const {
    toggleMemberSuspension,
    togglePhotoVisibility,
    updateMemberProfile,
    updateReportStatus,
    activities,
  } = useMembers();

  const [activeTab, setActiveTab] = useState<MainTabKey>("personal");
  const [requestTab, setRequestTab] = useState<RequestCategory>("Accepted");
  const [requestPage, setRequestPage] = useState(1);
  const [reportPage, setReportPage] = useState(1);

  const [detailMember, setDetailMember] = useState<Record<string, unknown> | null>(
    null
  );
  const [photos, setPhotos] = useState<MemberPhotoItem[]>(member.photos ?? []);
  const [subscriptions, setSubscriptions] = useState<MemberSubscriptionRow[]>(
    member.subscriptions ?? []
  );
  const [reports, setReports] = useState<MemberReportRecord[]>([]);

  const [selectedReport, setSelectedReport] =
    useState<MemberReportRecord | null>(null);
  const [draftReportStatus, setDraftReportStatus] =
    useState<ReportStatus>("In Process");
  const [selectedMatch, setSelectedMatch] =
    useState<MemberRequestItem | null>(null);

  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: member.name,
    age: String(member.age),
    city: member.city,
    mobile: member.personal.mobile,
    email: member.personal.email,
    education: member.educationProfession.education,
    profession: member.educationProfession.profession,
    about: member.about,
  });

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get<{
        member?: Record<string, unknown>;
        media?: Array<Record<string, unknown>>;
        subscriptions?: Array<Record<string, unknown>>;
        payments?: Array<Record<string, unknown>>;
        reports?: Array<Record<string, unknown>>;
      }>(`/admin/members/${member.id}`)
      .then((res) => {
        if (!active) return;
        if (res.data.member) setDetailMember(res.data.member);

        const mediaRows = (res.data.media ?? [])
          .filter((m) => m.kind === "photo")
          .map((m, idx) => ({
            id: String(m.id ?? `${member.id}-ph-${idx}`),
            label: `Photo ${idx + 1}`,
            url: `/api/media/object/${String(m.id ?? "")}`,
            visible: m.is_visible === 1 || m.is_visible === true,
          }));
        setPhotos(mediaRows);

        const paymentsBySub = new Map<string, Record<string, unknown>>();
        for (const p of res.data.payments ?? []) {
          if (p.subscription_id) {
            paymentsBySub.set(String(p.subscription_id), p);
          }
        }

        const subRows: MemberSubscriptionRow[] = (
          res.data.subscriptions ?? []
        ).map((s) => {
          const subId = String(s.id ?? "");
          const pay = paymentsBySub.get(subId);
          const paise = Number(pay?.amount_paise ?? 0) || 0;
          return {
            id: subId,
            plan: s.plan === "Gold" ? "Gold" : "Silver",
            amount: paise > 0 ? `₹${Math.round(paise / 100)}` : "--",
            method: pay?.gateway_ref ? "Gateway" : "UPI",
            upiReference: String(pay?.gateway_ref ?? subId),
            started: String(s.started_at ?? "").slice(0, 10),
            ends: String(s.expires_at ?? "").slice(0, 10),
            status: String(s.status ?? "Active"),
          };
        });
        setSubscriptions(subRows);

        const repRows: MemberReportRecord[] = (res.data.reports ?? []).map(
          (r) => {
            const prio = String(r.priority ?? "Medium");
            const st = String(r.status ?? "In Process");
            return {
              id: String(r.id ?? ""),
              ticket: String(r.ticket ?? ""),
              issue: String(r.issue ?? ""),
              description: String(r.description ?? ""),
              priority:
                prio === "High" || prio === "Low" ? prio : "Medium",
              status:
                st === "Solved" || st === "Escalated" ? st : "In Process",
            };
          }
        );
        setReports(repRows);
      })
      .catch(() => {
        // Keep context fallback values if detail fetch fails
      });

    return () => {
      active = false;
    };
  }, [member.id]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const addressObj = useMemo(
    () => safeJsonObject(detailMember?.address_json),
    [detailMember]
  );
  const familyObj = useMemo(
    () => safeJsonObject(detailMember?.family_json),
    [detailMember]
  );
  const prefsObj = useMemo(
    () => safeJsonObject(detailMember?.preferences_json),
    [detailMember]
  );

  const memberActivities = useMemo<MemberActivityItem[]>(() => {
    const matched = activities.filter(
      (a) => a.actorId === member.id || a.targetId === member.id
    );
    if (matched.length > 0) {
      return matched.map((a) => ({
        id: a.id,
        title: `${a.actorName} ${a.actionText}${
          a.targetName ? ` ${a.targetName}` : ""
        }`,
        timestamp: a.timestamp,
        tone: a.tone,
      }));
    }
    return [
      {
        id: "joined",
        title: "Joined Maratha Saathi",
        timestamp: member.joined,
        tone: "green",
      },
    ];
  }, [activities, member.id, member.joined]);

  const verificationBadge = getVerificationBadge(member.verificationStatus);

  const filteredRequests = useMemo(
    () => (member.requests ?? []).filter((req) => req.category === requestTab),
    [member.requests, requestTab]
  );

  const requestTotalPages = Math.max(
    1,
    Math.ceil(filteredRequests.length / ROWS_PER_PAGE)
  );
  const pagedRequests = useMemo(() => {
    const start = (requestPage - 1) * ROWS_PER_PAGE;
    return filteredRequests.slice(start, start + ROWS_PER_PAGE);
  }, [filteredRequests, requestPage]);

  const reportTotalPages = Math.max(
    1,
    Math.ceil(reports.length / ROWS_PER_PAGE)
  );
  const pagedReports = useMemo(() => {
    const start = (reportPage - 1) * ROWS_PER_PAGE;
    return reports.slice(start, start + ROWS_PER_PAGE);
  }, [reports, reportPage]);

  const handleTogglePhoto = async (photo: MemberPhotoItem) => {
    const nextVisible = !photo.visible;
    try {
      await togglePhotoVisibility(member.id, photo.id);
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, visible: nextVisible } : p))
      );
      setToast(
        nextVisible ? "Photo visibility turned on" : "Photo visibility restricted"
      );
    } catch (err) {
      setToast(getApiErrorMessage(err, "Failed to update photo visibility."));
    }
  };

  const handleOpenReport = (report: MemberReportRecord) => {
    setSelectedReport(report);
    setDraftReportStatus(report.status);
  };

  const handleSaveReportStatus = async () => {
    if (!selectedReport) return;
    setSubmitting(true);
    try {
      await updateReportStatus(selectedReport.id, draftReportStatus);
      setReports((prev) =>
        prev.map((rep) =>
          rep.id === selectedReport.id
            ? { ...rep, status: draftReportStatus }
            : rep
        )
      );
      setSelectedReport(null);
      setToast(
        `Ticket #${selectedReport.ticket} saved as ${draftReportStatus}`
      );
    } catch (err) {
      setToast(getApiErrorMessage(err, "Failed to update report status."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageText.trim()) return;
    setSubmitting(true);
    try {
      await apiClient.post("/admin/notifications", {
        title: `Message from Admin`,
        message: messageText.trim(),
        type: "Broadcast",
        channels: ["In-app list"],
        audience: { scope: "Individual", memberId: member.id },
        targetScreen: "Profile",
        status: "Sent",
        scheduleMode: "Send now",
        scheduledFor: null,
      });
      setMessageText("");
      setMessageModalOpen(false);
      setToast(`Message sent to ${member.name}`);
    } catch (err) {
      setToast(getApiErrorMessage(err, "Failed to send message."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSuspend = async () => {
    const isSuspending = member.accountStatus === "Active";
    setSubmitting(true);
    try {
      await toggleMemberSuspension(member.id);
      await onRefreshMembers();
      setSuspendReason("");
      setSuspendModalOpen(false);
      setToast(
        isSuspending
          ? `${member.name} has been suspended`
          : `${member.name} has been reactivated`
      );
    } catch (err) {
      setToast(getApiErrorMessage(err, "Failed to update account status."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = () => {
    setEditForm({
      name: member.name,
      age: String(member.age),
      city: member.city,
      mobile: member.personal.mobile,
      email: member.personal.email,
      education: member.educationProfession.education,
      profession: member.educationProfession.profession,
      about: member.about,
    });
    setEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    const parsedAge = Number.parseInt(editForm.age, 10);
    setSubmitting(true);
    try {
      await updateMemberProfile(member.id, {
        name: editForm.name.trim() || member.name,
        age:
          Number.isFinite(parsedAge) && parsedAge > 0 ? parsedAge : member.age,
        city: editForm.city.trim() || member.city,
        mobile: editForm.mobile.trim(),
        email: editForm.email.trim(),
        education: editForm.education.trim(),
        profession: editForm.profession.trim(),
        about: editForm.about.trim(),
      });
      await onRefreshMembers();
      setEditModalOpen(false);
      setToast("Member profile updated");
    } catch (err) {
      setToast(getApiErrorMessage(err, "Failed to update member profile."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewRequestProfile = (req: MemberRequestItem) => {
    const lookupId = req.targetMemberId ?? req.userId;
    const match = allMembers.find((item) => item.id === lookupId);
    if (match) {
      navigate(`/members/${match.id}`);
    } else {
      setSelectedMatch(req);
    }
  };

  const requestDateCol =
    REQUEST_SUBTABS.find((tab) => tab.key === requestTab)?.dateCol ?? "Date";

  const reqStartIndex =
    filteredRequests.length === 0 ? 0 : (requestPage - 1) * ROWS_PER_PAGE + 1;
  const reqEndIndex = Math.min(
    requestPage * ROWS_PER_PAGE,
    filteredRequests.length
  );

  const repStartIndex =
    reports.length === 0 ? 0 : (reportPage - 1) * ROWS_PER_PAGE + 1;
  const repEndIndex = Math.min(reportPage * ROWS_PER_PAGE, reports.length);

  if (selectedReport) {
    return (
      <div className="md-wrap">
        <button
          type="button"
          className="md-back-btn"
          onClick={() => setSelectedReport(null)}
        >
          {ICONS.chevronLeft}
          <span>Profile</span>
        </button>

        <div className="md-card md-report-detail">
          <div className="md-readonly-box bold">{selectedReport.issue}</div>

          <div className="md-priority-row">
            <span>Priority:</span>
            <span className={getPriorityBadgeClass(selectedReport.priority)}>
              {selectedReport.priority}
            </span>
          </div>

          <div className="md-readonly-box tall">
            {selectedReport.description}
          </div>

          <select
            className="md-select"
            value={draftReportStatus}
            onChange={(e) =>
              setDraftReportStatus(e.target.value as ReportStatus)
            }
            aria-label="Select Status"
          >
            {REPORT_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <div className="md-detail-actions">
            <button
              type="button"
              className="md-btn md-btn-muted"
              onClick={() => setSelectedReport(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="md-btn md-btn-primary"
              disabled={submitting}
              onClick={handleSaveReportStatus}
            >
              {submitting ? "Saving..." : "Save"}
            </button>
          </div>
        </div>

        {toast ? <div className="md-toast">{toast}</div> : null}
      </div>
    );
  }

  const dobVal = String(detailMember?.dob ?? member.personal.dob ?? "");
  const maritalVal = String(
    detailMember?.marital_status ?? member.personal.maritalStatus ?? ""
  );
  const heightVal = detailMember?.height_cm
    ? `${detailMember.height_cm} cm`
    : member.personal.height;
  const dietVal = String(detailMember?.diet ?? member.personal.diet ?? "");
  const incomeVal = String(
    detailMember?.income_range ?? member.educationProfession.annualIncome ?? ""
  );
  const managedByVal = String(
    detailMember?.family_relation ?? member.managedBy ?? "Self"
  );

  return (
    <div className="md-wrap">
      <button
        type="button"
        className="md-back-btn"
        onClick={() => navigate("/members")}
      >
        {ICONS.chevronLeft}
        <span>All Members</span>
      </button>

      <div className="md-card md-header-card">
        <div className="md-header-left">
          {member.avatarUrl ? (
            <img
              src={member.avatarUrl}
              alt={member.name}
              className="md-avatar"
            />
          ) : (
            <div className="md-avatar-fallback">{getInitials(member.name)}</div>
          )}

          <div className="md-header-info">
            <h2 className="md-name">{member.name}</h2>
            <p className="md-meta">
              {member.id} &bull; {member.age || "--"} &bull;{" "}
              {member.city || "--"} &bull;{" "}
              {member.educationProfession.profession || "--"} &bull; Managed by{" "}
              {managedByVal}
            </p>
            <div className="md-badges">
              <span className={verificationBadge.className}>
                {verificationBadge.label}
              </span>
              <span className={getPlanBadgeClass(member.plan)}>
                {member.plan}
              </span>
              <span
                className={
                  member.accountStatus === "Active"
                    ? "md-badge md-badge-green"
                    : "md-badge md-badge-red"
                }
              >
                {member.accountStatus}
              </span>
            </div>
          </div>
        </div>

        <div className="md-header-actions">
          <button
            type="button"
            className="md-btn md-btn-outline"
            onClick={() => setMessageModalOpen(true)}
          >
            Send Message
          </button>
          <button
            type="button"
            className="md-btn md-btn-plum"
            onClick={() => setSuspendModalOpen(true)}
          >
            {member.accountStatus === "Active" ? "Suspend" : "Activate"}
          </button>
          <button
            type="button"
            className="md-btn md-btn-primary"
            onClick={handleOpenEdit}
          >
            Edit Profile
          </button>
        </div>
      </div>

      <div className="md-tabs-bar" role="tablist" aria-label="Member sections">
        {MAIN_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`md-tab-btn${activeTab === tab.key ? " active" : ""}`}
            onClick={() => {
              setActiveTab(tab.key);
              setSelectedReport(null);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "personal" ? (
        <div className="md-stack">
          <div className="md-card">
            <h3 className="md-section-title">About</h3>
            <p className="md-about-text">{member.about || "Not specified"}</p>
          </div>

          <div className="md-card">
            <h3 className="md-section-title">Details</h3>
            <div className="md-grid-4">
              <div className="md-col">
                <InfoItem
                  icon={ICONS.phone}
                  label="Mobile"
                  value={member.personal.mobile}
                />
                <InfoItem
                  icon={ICONS.mail}
                  label="Email"
                  value={member.personal.email}
                />
                <InfoItem
                  icon={ICONS.calendar}
                  label="Date of Birth"
                  value={dobVal}
                />
                <InfoItem
                  icon={ICONS.clock}
                  label="Time of Birth"
                  value={member.personal.timeOfBirth}
                />
              </div>

              <div className="md-col">
                <InfoItem
                  icon={ICONS.pin}
                  label="Place of Birth"
                  value={member.personal.placeOfBirth}
                />
                <InfoItem
                  icon={ICONS.users}
                  label="Sub-Caste"
                  value={member.subCaste}
                />
                <InfoItem
                  icon={ICONS.user}
                  label="Gender"
                  value={member.gender}
                />
                <InfoItem
                  icon={ICONS.heart}
                  label="Marital Status"
                  value={maritalVal}
                />
              </div>

              <div className="md-col">
                <InfoItem
                  icon={ICONS.drop}
                  label="Blood Group"
                  value={member.personal.bloodGroup}
                />
                <InfoItem
                  icon={ICONS.smile}
                  label="Complexion"
                  value={member.personal.complexion}
                />
                <InfoItem
                  icon={ICONS.ruler}
                  label="Height"
                  value={heightVal}
                />
                <InfoItem
                  icon={ICONS.scale}
                  label="Weight"
                  value={member.personal.weight}
                />
              </div>

              <div className="md-col">
                <InfoItem
                  icon={ICONS.flame}
                  label="Manglik"
                  value={member.personal.manglik}
                />
                <InfoItem
                  icon={ICONS.accessibility}
                  label="Physical Disability"
                  value={member.personal.physicalDisability}
                />
                <InfoItem
                  icon={ICONS.utensils}
                  label="Diet"
                  value={dietVal}
                />
                <InfoItem
                  icon={ICONS.glasses}
                  label="Spectacles"
                  value={member.personal.spectacles}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "address" ? (
        <div className="md-card">
          <h3 className="md-section-title">Address</h3>
          <div className="md-grid-2">
            <div className="md-col">
              <InfoItem
                icon={ICONS.globe}
                label="Country"
                value={String(addressObj.country ?? member.address.country ?? "")}
              />
              <InfoItem
                icon={ICONS.globe}
                label="State"
                value={String(addressObj.state ?? member.address.state ?? "")}
              />
              <InfoItem
                icon={ICONS.building}
                label="City"
                value={String(addressObj.city ?? member.city ?? "")}
              />
              <InfoItem
                icon={ICONS.landmark}
                label="Landmark"
                value={String(
                  addressObj.landmark ?? member.address.landmark ?? ""
                )}
              />
            </div>
            <div className="md-col">
              <InfoItem
                icon={ICONS.home}
                label="House/Flat no"
                value={String(
                  addressObj.houseFlatNo ?? member.address.houseFlatNo ?? ""
                )}
              />
              <InfoItem
                icon={ICONS.map}
                label="PINCODE"
                value={String(
                  addressObj.pincode ?? member.address.pincode ?? ""
                )}
              />
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "family" ? (
        <div className="md-card">
          <h3 className="md-section-title">Family</h3>
          <div className="md-grid-3">
            <div className="md-col">
              <InfoItem
                icon={ICONS.user}
                label="Father's Name"
                value={String(
                  familyObj.fatherName ?? member.family.fatherName ?? ""
                )}
              />
              <InfoItem
                icon={ICONS.user}
                label="Mother's Name"
                value={String(
                  familyObj.motherName ?? member.family.motherName ?? ""
                )}
              />
              <InfoItem
                icon={ICONS.phone}
                label="Father's/Mother's Mobile No."
                value={String(
                  familyObj.parentMobile ?? member.family.parentMobile ?? ""
                )}
              />
            </div>
            <div className="md-col">
              <InfoItem
                icon={ICONS.users}
                label="Brother"
                value={String(familyObj.brothers ?? member.family.brothers ?? "")}
              />
              <InfoItem
                icon={ICONS.users}
                label="Sister"
                value={String(familyObj.sisters ?? member.family.sisters ?? "")}
              />
              <InfoItem
                icon={ICONS.pin}
                label="Family Native Region"
                value={String(
                  familyObj.nativeRegion ?? member.family.nativeRegion ?? ""
                )}
              />
            </div>
            <div className="md-col">
              <InfoItem
                icon={ICONS.pin}
                label="Family Native Village/Town"
                value={String(
                  familyObj.nativeVillage ?? member.family.nativeVillage ?? ""
                )}
              />
              <InfoItem
                icon={ICONS.rupee}
                label="Family Wealth"
                value={String(familyObj.wealth ?? member.family.wealth ?? "")}
              />
              <InfoItem
                icon={ICONS.network}
                label="Family Relatives"
                value={String(
                  familyObj.relatives ?? member.family.relatives ?? ""
                )}
              />
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "education" ? (
        <div className="md-card">
          <h3 className="md-section-title">Education &amp; Profession</h3>
          <div className="md-col">
            <InfoItem
              icon={ICONS.gradCap}
              label="Education"
              value={String(
                detailMember?.education ??
                  member.educationProfession.education ??
                  ""
              )}
            />
            <InfoItem
              icon={ICONS.briefcase}
              label="Profession"
              value={String(
                detailMember?.profession ??
                  member.educationProfession.profession ??
                  ""
              )}
            />
            <InfoItem
              icon={ICONS.pin}
              label="Job Location"
              value={member.educationProfession.jobLocation}
            />
            <InfoItem
              icon={ICONS.rupee}
              label="Annual Income (approx.)"
              value={incomeVal}
            />
          </div>
        </div>
      ) : null}

      {activeTab === "photos" ? (
        <div className="md-card">
          <h3 className="md-section-title">Photos</h3>
          {photos.length > 0 ? (
            <div className="md-photos-grid">
              {photos.map((photo) => (
                <div key={photo.id} className="md-photo-card">
                  <div className="md-photo-frame">
                    {photo.url ? (
                      <img
                        src={photo.url}
                        alt={photo.label}
                        className={`md-photo-img${photo.visible ? "" : " restricted"}`}
                      />
                    ) : (
                      <div className="md-photo-placeholder">
                        {ICONS.imagePlaceholder}
                        <span>{photo.label}</span>
                      </div>
                    )}
                    {!photo.visible ? (
                      <span className="md-photo-pill">Restricted</span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    className={`md-photo-toggle-btn ${photo.visible ? "restrict" : "enable"}`}
                    onClick={() => handleTogglePhoto(photo)}
                  >
                    {photo.visible
                      ? "Restrict Visibility"
                      : "Turn On Visibility"}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="md-about-text">No photos uploaded yet.</p>
          )}
        </div>
      ) : null}

      {activeTab === "preferences" ? (
        <div className="md-card">
          <h3 className="md-section-title">Expectations</h3>
          <div className="md-grid-3">
            <div className="md-col">
              <InfoItem
                icon={ICONS.user}
                label="Age"
                value={String(prefsObj.age ?? member.expectations.age ?? "")}
              />
              <InfoItem
                icon={ICONS.ruler}
                label="Height"
                value={String(
                  prefsObj.height ?? member.expectations.height ?? ""
                )}
              />
              <InfoItem
                icon={ICONS.utensils}
                label="Diet"
                value={String(prefsObj.diet ?? member.expectations.diet ?? "")}
              />
              <InfoItem
                icon={ICONS.heart}
                label="Marital Status"
                value={String(
                  prefsObj.maritalStatus ??
                    member.expectations.maritalStatus ??
                    ""
                )}
              />
            </div>
            <div className="md-col">
              <InfoItem
                icon={ICONS.users}
                label="Caste"
                value={String(prefsObj.caste ?? member.expectations.caste ?? "")}
              />
              <InfoItem
                icon={ICONS.flame}
                label="Manglik"
                value={String(
                  prefsObj.manglik ?? member.expectations.manglik ?? ""
                )}
              />
              <InfoItem
                icon={ICONS.globe}
                label="Preferred Country"
                value={String(
                  prefsObj.preferredCountry ??
                    member.expectations.preferredCountry ??
                    ""
                )}
              />
              <InfoItem
                icon={ICONS.pin}
                label="Preferred City"
                value={String(
                  prefsObj.preferredCity ??
                    member.expectations.preferredCity ??
                    ""
                )}
              />
            </div>
            <div className="md-col">
              <InfoItem
                icon={ICONS.gradCap}
                label="Education"
                value={String(
                  prefsObj.education ?? member.expectations.education ?? ""
                )}
              />
              <InfoItem
                icon={ICONS.rupee}
                label="Earning"
                value={String(
                  prefsObj.earning ?? member.expectations.earning ?? ""
                )}
              />
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === "subscription" ? (
        <div className="md-table-card">
          <div className="md-table-scroll">
            <table className="md-table">
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Started</th>
                  <th>Ends</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.length > 0 ? (
                  subscriptions.map((sub) => (
                    <tr key={sub.id}>
                      <td>
                        <span className={getPlanBadgeClass(sub.plan)}>
                          {sub.plan}
                        </span>
                      </td>
                      <td>{sub.amount}</td>
                      <td>{sub.method}</td>
                      <td>{sub.upiReference}</td>
                      <td>{sub.started}</td>
                      <td>{sub.ends}</td>
                      <td>
                        <span
                          className={
                            sub.status === "Active"
                              ? "md-badge md-badge-green"
                              : "md-badge md-badge-red"
                          }
                        >
                          {sub.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="md-empty-row">
                      No subscription history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {activeTab === "requests" ? (
        <div>
          <div className="md-subtabs-row">
            {REQUEST_SUBTABS.map((sub) => {
              const count =
                member.requestTotals?.[sub.key] ??
                (member.requests ?? []).filter(
                  (req) => req.category === sub.key
                ).length;
              return (
                <button
                  key={sub.key}
                  type="button"
                  className={`md-subtab-pill${requestTab === sub.key ? " active" : ""}`}
                  onClick={() => {
                    setRequestTab(sub.key);
                    setRequestPage(1);
                  }}
                >
                  {sub.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="md-table-card">
            <div className="md-table-scroll">
              <table className="md-table">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Managed By</th>
                    <th>Sub Caste</th>
                    <th>{requestDateCol}</th>
                    <th>Plan</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRequests.length > 0 ? (
                    pagedRequests.map((req) => (
                      <tr key={req.id}>
                        <td>{req.userId}</td>
                        <td>{req.name}</td>
                        <td>{req.age}</td>
                        <td>{req.managedBy}</td>
                        <td>{req.subCaste}</td>
                        <td>{req.dateLabel}</td>
                        <td>
                          <span className={getPlanBadgeClass(req.plan)}>
                            {req.plan}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="md-btn md-btn-primary md-btn-sm"
                            onClick={() => handleViewRequestProfile(req)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="md-empty-row">
                        No {requestTab.toLowerCase()} requests found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {filteredRequests.length > 0 ? (
            <div className="md-pagination">
              <span className="md-page-summary">
                Showing {reqStartIndex}–{reqEndIndex} of{" "}
                {filteredRequests.length}
              </span>
              <div className="md-page-controls">
                <button
                  type="button"
                  className="md-page-btn"
                  disabled={requestPage === 1}
                  onClick={() => setRequestPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  {ICONS.chevronLeft}
                </button>
                {buildPagination(requestPage, requestTotalPages).map(
                  (item, idx) =>
                    item === "..." ? (
                      <span key={`req-gap-${idx}`} className="md-page-ellipsis">
                        ...
                      </span>
                    ) : (
                      <button
                        key={`req-page-${item}`}
                        type="button"
                        className={`md-page-btn${requestPage === item ? " active" : ""}`}
                        onClick={() => setRequestPage(item)}
                      >
                        {item}
                      </button>
                    )
                )}
                <button
                  type="button"
                  className="md-page-btn"
                  disabled={requestPage === requestTotalPages}
                  onClick={() =>
                    setRequestPage((p) => Math.min(requestTotalPages, p + 1))
                  }
                  aria-label="Next page"
                >
                  {ICONS.chevronRight}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {activeTab === "reports" ? (
        <div>
          <div className="md-table-card">
            <div className="md-table-scroll">
              <table className="md-table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Issue</th>
                    <th>Description</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedReports.length > 0 ? (
                    pagedReports.map((rep) => (
                      <tr key={rep.id}>
                        <td>{rep.ticket}</td>
                        <td>{rep.issue}</td>
                        <td className="md-desc-cell" title={rep.description}>
                          {rep.description}
                        </td>
                        <td>
                          <span className={getPriorityBadgeClass(rep.priority)}>
                            {rep.priority}
                          </span>
                        </td>
                        <td>
                          <span
                            className={getReportStatusBadgeClass(rep.status)}
                          >
                            {rep.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="md-btn md-btn-primary md-btn-sm"
                            onClick={() => handleOpenReport(rep)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="md-empty-row">
                        No reports raised for this member.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {reports.length > 0 ? (
            <div className="md-pagination">
              <span className="md-page-summary">
                Showing {repStartIndex}–{repEndIndex} of {reports.length}
              </span>
              <div className="md-page-controls">
                <button
                  type="button"
                  className="md-page-btn"
                  disabled={reportPage === 1}
                  onClick={() => setReportPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  {ICONS.chevronLeft}
                </button>
                {buildPagination(reportPage, reportTotalPages).map(
                  (item, idx) =>
                    item === "..." ? (
                      <span key={`rep-gap-${idx}`} className="md-page-ellipsis">
                        ...
                      </span>
                    ) : (
                      <button
                        key={`rep-page-${item}`}
                        type="button"
                        className={`md-page-btn${reportPage === item ? " active" : ""}`}
                        onClick={() => setReportPage(item)}
                      >
                        {item}
                      </button>
                    )
                )}
                <button
                  type="button"
                  className="md-page-btn"
                  disabled={reportPage === reportTotalPages}
                  onClick={() =>
                    setReportPage((p) => Math.min(reportTotalPages, p + 1))
                  }
                  aria-label="Next page"
                >
                  {ICONS.chevronRight}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {activeTab === "activity" ? (
        <div className="md-card">
          <h3 className="md-section-title">Recent Activity</h3>
          <div className="md-activity-list">
            {memberActivities.map((item) => (
              <div key={item.id} className="md-activity-item">
                <span className={`md-dot md-dot-${item.tone}`} />
                <div>
                  <p className="md-activity-title">{item.title}</p>
                  <p className="md-activity-time">{item.timestamp}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {selectedMatch ? (
        <div
          className="md-modal-backdrop"
          onClick={() => setSelectedMatch(null)}
        >
          <div className="md-modal" onClick={(e) => e.stopPropagation()}>
            <div className="md-modal-header">
              <h3 className="md-modal-title">{selectedMatch.name}</h3>
              <button
                type="button"
                className="md-modal-close"
                onClick={() => setSelectedMatch(null)}
                aria-label="Close"
              >
                {ICONS.close}
              </button>
            </div>
            <div className="md-modal-body">
              <div className="md-grid-2">
                <InfoItem
                  icon={ICONS.user}
                  label="User ID"
                  value={selectedMatch.userId}
                />
                <InfoItem
                  icon={ICONS.calendar}
                  label="Age"
                  value={`${selectedMatch.age} Years`}
                />
                <InfoItem
                  icon={ICONS.users}
                  label="Sub Caste"
                  value={selectedMatch.subCaste}
                />
                <InfoItem
                  icon={ICONS.briefcase}
                  label="Managed By"
                  value={selectedMatch.managedBy}
                />
                <InfoItem
                  icon={ICONS.clock}
                  label={requestDateCol}
                  value={selectedMatch.dateLabel}
                />
                <InfoItem
                  icon={ICONS.heart}
                  label="Plan"
                  value={selectedMatch.plan}
                />
              </div>
            </div>
            <div className="md-modal-footer">
              <button
                type="button"
                className="md-btn md-btn-primary"
                onClick={() => setSelectedMatch(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {messageModalOpen ? (
        <div
          className="md-modal-backdrop"
          onClick={() => setMessageModalOpen(false)}
        >
          <div className="md-modal" onClick={(e) => e.stopPropagation()}>
            <div className="md-modal-header">
              <h3 className="md-modal-title">Send Message to {member.name}</h3>
              <button
                type="button"
                className="md-modal-close"
                onClick={() => setMessageModalOpen(false)}
                aria-label="Close"
              >
                {ICONS.close}
              </button>
            </div>
            <div className="md-modal-body">
              <div className="md-field">
                <label htmlFor="md-msg-box">Message</label>
                <textarea
                  id="md-msg-box"
                  className="md-textarea"
                  placeholder="Write an admin notification or follow-up message..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                />
              </div>
            </div>
            <div className="md-modal-footer">
              <button
                type="button"
                className="md-btn md-btn-muted"
                onClick={() => setMessageModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="md-btn md-btn-primary"
                disabled={!messageText.trim() || submitting}
                onClick={handleSendMessage}
              >
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {suspendModalOpen ? (
        <div
          className="md-modal-backdrop"
          onClick={() => setSuspendModalOpen(false)}
        >
          <div className="md-modal" onClick={(e) => e.stopPropagation()}>
            <div className="md-modal-header">
              <h3 className="md-modal-title">
                {member.accountStatus === "Active"
                  ? "Suspend Member"
                  : "Activate Member"}
              </h3>
              <button
                type="button"
                className="md-modal-close"
                onClick={() => setSuspendModalOpen(false)}
                aria-label="Close"
              >
                {ICONS.close}
              </button>
            </div>
            <div className="md-modal-body">
              <p className="md-about-text">
                {member.accountStatus === "Active"
                  ? `Suspending ${member.name} (${member.id}) will restrict access until reactivated by an admin.`
                  : `Reactivating ${member.name} (${member.id}) will restore normal account access.`}
              </p>
              {member.accountStatus === "Active" ? (
                <div className="md-field">
                  <label htmlFor="md-suspend-reason">Reason (optional)</label>
                  <textarea
                    id="md-suspend-reason"
                    className="md-textarea"
                    placeholder="Add reason for suspending this account..."
                    value={suspendReason}
                    onChange={(e) => setSuspendReason(e.target.value)}
                  />
                </div>
              ) : null}
            </div>
            <div className="md-modal-footer">
              <button
                type="button"
                className="md-btn md-btn-muted"
                onClick={() => setSuspendModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="md-btn md-btn-primary"
                disabled={submitting}
                onClick={handleConfirmSuspend}
              >
                {submitting
                  ? "Updating..."
                  : member.accountStatus === "Active"
                    ? "Confirm Suspend"
                    : "Activate Account"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editModalOpen ? (
        <div
          className="md-modal-backdrop"
          onClick={() => setEditModalOpen(false)}
        >
          <div className="md-modal" onClick={(e) => e.stopPropagation()}>
            <div className="md-modal-header">
              <h3 className="md-modal-title">Edit Member Profile</h3>
              <button
                type="button"
                className="md-modal-close"
                onClick={() => setEditModalOpen(false)}
                aria-label="Close"
              >
                {ICONS.close}
              </button>
            </div>
            <div className="md-modal-body">
              <div className="md-form-grid">
                <div className="md-field">
                  <label htmlFor="md-edit-name">Full Name</label>
                  <input
                    id="md-edit-name"
                    className="md-input"
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                  />
                </div>
                <div className="md-field">
                  <label htmlFor="md-edit-age">Age</label>
                  <input
                    id="md-edit-age"
                    type="number"
                    className="md-input"
                    value={editForm.age}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, age: e.target.value }))
                    }
                  />
                </div>
                <div className="md-field">
                  <label htmlFor="md-edit-city">City</label>
                  <input
                    id="md-edit-city"
                    className="md-input"
                    value={editForm.city}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                  />
                </div>
                <div className="md-field">
                  <label htmlFor="md-edit-mobile">Mobile</label>
                  <input
                    id="md-edit-mobile"
                    className="md-input"
                    value={editForm.mobile}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        mobile: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="md-field">
                  <label htmlFor="md-edit-edu">Education</label>
                  <input
                    id="md-edit-edu"
                    className="md-input"
                    value={editForm.education}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        education: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="md-field">
                  <label htmlFor="md-edit-prof">Profession</label>
                  <input
                    id="md-edit-prof"
                    className="md-input"
                    value={editForm.profession}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        profession: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="md-field full">
                  <label htmlFor="md-edit-email">Email</label>
                  <input
                    id="md-edit-email"
                    type="email"
                    className="md-input"
                    value={editForm.email}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="md-field full">
                  <label htmlFor="md-edit-about">About</label>
                  <textarea
                    id="md-edit-about"
                    className="md-textarea"
                    value={editForm.about}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        about: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            </div>
            <div className="md-modal-footer">
              <button
                type="button"
                className="md-btn md-btn-muted"
                onClick={() => setEditModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="md-btn md-btn-primary"
                disabled={submitting}
                onClick={handleSaveEdit}
              >
                {submitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? <div className="md-toast">{toast}</div> : null}
    </div>
  );
}

export function MemberDetail() {
  const { memberId } = useParams<{ memberId: string }>();
  const navigate = useNavigate();
  const { members, refreshAll } = useMembers();

  const member = members.find((item) => item.id === memberId);

  if (!member) {
    return (
      <div className="md-wrap">
        <button
          type="button"
          className="md-back-btn"
          onClick={() => navigate("/members")}
        >
          {ICONS.chevronLeft}
          <span>All Members</span>
        </button>
        <div className="md-card">
          <p className="md-about-text">Member not found.</p>
        </div>
      </div>
    );
  }

  return (
    <MemberDetailView
      key={member.id}
      member={member}
      allMembers={members}
      onRefreshMembers={refreshAll}
    />
  );
}