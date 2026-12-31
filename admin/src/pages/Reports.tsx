import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  type ReportPriority,
  type ReportRecord,
  type ReportStatus,
  useMembers,
} from "../context/MembersContext";
import type {
  MemberRecord,
  PlanType,
  VerificationStatus,
} from "../types/member";
import "../styles/reports.css";

type DropdownKey = "priority" | "status";

interface ReportFilters {
  priority: string;
  status: string;
}

const EMPTY_FILTERS: ReportFilters = {
  priority: "",
  status: "",
};

const PRIORITY_OPTIONS: readonly ReportPriority[] = ["High", "Medium", "Low"];
const STATUS_OPTIONS: readonly ReportStatus[] = [
  "Solved",
  "In Process",
  "Escalated",
];

const PAGE_SIZE = 8;

function getInitials(name?: string | null): string {
  const parts = String(name ?? "M")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "M";
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "M"
  );
}

function getPriorityBadgeClass(priority: ReportPriority): string {
  if (priority === "High") return "rep-badge rep-badge-red";
  if (priority === "Medium") return "rep-badge rep-badge-amber";
  return "rep-badge rep-badge-blue";
}

function getStatusBadgeClass(status: ReportStatus): string {
  if (status === "Solved") return "rep-badge rep-badge-green";
  if (status === "In Process") return "rep-badge rep-badge-amber";
  return "rep-badge rep-badge-red";
}

function getPlanBadgeClass(plan: PlanType): string {
  if (plan === "Gold") return "rep-badge rep-badge-gold";
  if (plan === "Silver") return "rep-badge rep-badge-silver";
  return "rep-badge rep-badge-free";
}

function getVerificationBadge(status: VerificationStatus): {
  label: string;
  className: string;
} {
  if (status === "Verified") {
    return { label: "ID Verified", className: "rep-badge rep-badge-green" };
  }
  if (status === "Pending") {
    return { label: "ID Pending", className: "rep-badge rep-badge-amber" };
  }
  return { label: "Not Submitted", className: "rep-badge rep-badge-red" };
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

interface InlineDropdownProps {
  label: string;
  value: string;
  options: readonly string[];
  isOpen: boolean;
  minWidth?: number;
  onToggle: () => void;
  onSelect: (nextValue: string) => void;
}

function InlineDropdown({
  label,
  value,
  options,
  isOpen,
  minWidth = 118,
  onToggle,
  onSelect,
}: InlineDropdownProps) {
  return (
    <div className="rep-dropdown">
      <button
        type="button"
        className={`rep-dropdown-trigger${isOpen ? " open" : ""}${value ? " selected" : ""}`}
        style={{ minWidth }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <span>{value || label}</span>
        <svg
          width={14}
          height={14}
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
        <div className="rep-dropdown-menu" role="listbox" aria-label={label}>
          {options.map((option) => {
            const isSelected = value === option;
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`rep-dropdown-option${isSelected ? " active" : ""}`}
                onClick={() => onSelect(isSelected ? "" : option)}
              >
                {option}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

interface ReportDetailViewProps {
  report: ReportRecord;
  member?: MemberRecord;
  onSaved: (message: string) => void;
}

function ReportDetailView({
  report,
  member,
  onSaved,
}: ReportDetailViewProps) {
  const navigate = useNavigate();
  const { updateReportStatus } = useMembers();
  const [draftStatus, setDraftStatus] = useState<ReportStatus>(
    report.status ?? "In Process"
  );
  const [saving, setSaving] = useState(false);

  const displayName = member?.name ?? "Unknown Member";
  const displayId = member?.id ?? report.memberId;
  const profession =
    member?.educationProfession?.profession ?? "Not specified";
  const verificationBadge = member
    ? getVerificationBadge(member.verificationStatus ?? "Not Submitted")
    : null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateReportStatus(report.id, draftStatus);
      onSaved(`Ticket #${report.ticket} updated to ${draftStatus}`);
      navigate("/reports");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rep-wrap">
      <button
        type="button"
        className="rep-back-btn"
        onClick={() => navigate("/reports")}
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
        <span>Reports</span>
      </button>

      <div className="rep-card rep-header-card">
        <div className="rep-header-left">
          {member?.avatarUrl ? (
            <img
              src={member.avatarUrl}
              alt={displayName}
              className="rep-avatar"
            />
          ) : (
            <div className="rep-avatar-fallback">{getInitials(displayName)}</div>
          )}

          <div className="rep-header-info">
            <h2 className="rep-name">{displayName}</h2>
            <p className="rep-meta">
              {member
                ? `${displayId} • ${member.age ?? "--"} • ${member.city ?? "--"} • ${profession} • Managed by ${member.managedBy ?? "Self"}`
                : `${displayId} • Ticket #${report.ticket}`}
            </p>
            {member && verificationBadge ? (
              <div className="rep-badges">
                <span className={verificationBadge.className}>
                  {verificationBadge.label}
                </span>
                <span className={getPlanBadgeClass(member.plan ?? "Free")}>
                  {member.plan ?? "Free"}
                </span>
                <span
                  className={
                    member.accountStatus === "Active"
                      ? "rep-badge rep-badge-green"
                      : "rep-badge rep-badge-red"
                  }
                >
                  {member.accountStatus ?? "Active"}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          className="rep-btn-profile"
          disabled={!member}
          onClick={() => {
            if (member) navigate(`/members/${member.id}`);
          }}
        >
          View Profile
        </button>
      </div>

      <div className="rep-card rep-detail-card">
        <div className="rep-readonly-box bold">{report.issue}</div>

        <div className="rep-priority-row">
          <span>Priority:</span>
          <span className={getPriorityBadgeClass(report.priority ?? "Low")}>
            {report.priority ?? "Low"}
          </span>
        </div>

        <div className="rep-readonly-box tall">{report.description}</div>

        <div className="rep-select-wrap">
          <select
            className="rep-select"
            value={draftStatus}
            onChange={(e) => setDraftStatus(e.target.value as ReportStatus)}
            aria-label="Select Status"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <span className="rep-select-chevron" aria-hidden="true">
            <svg
              width={16}
              height={16}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </div>

        <div className="rep-detail-actions">
          <button
            type="button"
            className="rep-btn-cancel"
            onClick={() => navigate("/reports")}
          >
            Cancel
          </button>
          <button
            type="button"
            className="rep-btn-save"
            disabled={saving}
            onClick={() => {
              void handleSave();
            }}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Reports() {
  const { ticketId } = useParams<{ ticketId?: string }>();
  const navigate = useNavigate();
  const { members, reports } = useMembers();
  const safeMembers = Array.isArray(members) ? members : [];
  const safeReports = Array.isArray(reports) ? reports : [];
  const filterRowRef = useRef<HTMLDivElement | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [draftFilters, setDraftFilters] =
    useState<ReportFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<ReportFilters>(EMPTY_FILTERS);
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        filterRowRef.current &&
        !filterRowRef.current.contains(event.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const membersById = useMemo(() => {
    const map = new Map<string, MemberRecord>();
    safeMembers.forEach((member) => {
      if (member?.id) map.set(member.id, member);
    });
    return map;
  }, [safeMembers]);

  const filteredReports = useMemo(() => {
    const query = appliedQuery.trim().toLowerCase();

    return safeReports.filter((report) => {
      const member = membersById.get(report?.memberId ?? "");

      if (query) {
        const matches =
          String(report?.ticket ?? "").toLowerCase().includes(query) ||
          String(report?.memberId ?? "").toLowerCase().includes(query) ||
          String(member?.name ?? "").toLowerCase().includes(query) ||
          String(report?.issue ?? "").toLowerCase().includes(query) ||
          String(report?.description ?? "").toLowerCase().includes(query);
        if (!matches) return false;
      }

      if (
        appliedFilters.priority &&
        report?.priority !== appliedFilters.priority
      ) {
        return false;
      }
      if (appliedFilters.status && report?.status !== appliedFilters.status) {
        return false;
      }

      return true;
    });
  }, [safeReports, membersById, appliedQuery, appliedFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredReports.slice(start, start + PAGE_SIZE);
  }, [filteredReports, safePage]);

  const handleApply = (event?: FormEvent<HTMLFormElement>) => {
    if (event) event.preventDefault();
    setAppliedQuery(searchInput);
    setAppliedFilters(draftFilters);
    setOpenDropdown(null);
    setPage(1);
  };

  const handleReset = () => {
    setSearchInput("");
    setAppliedQuery("");
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setOpenDropdown(null);
    setPage(1);
  };

  if (ticketId) {
    const selectedReport = safeReports.find(
      (item) => item?.ticket === ticketId || item?.id === ticketId
    );

    if (!selectedReport) {
      return (
        <div className="rep-wrap">
          <button
            type="button"
            className="rep-back-btn"
            onClick={() => navigate("/reports")}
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
            <span>Reports</span>
          </button>
          <div className="rep-card">Report ticket not found.</div>
          {toast ? <div className="rep-toast">{toast}</div> : null}
        </div>
      );
    }

    return (
      <>
        <ReportDetailView
          key={selectedReport.id}
          report={selectedReport}
          member={membersById.get(selectedReport.memberId)}
          onSaved={setToast}
        />
        {toast ? <div className="rep-toast">{toast}</div> : null}
      </>
    );
  }

  const startIndex =
    filteredReports.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredReports.length);

  return (
    <div className="rep-wrap">
      <div className="rep-card rep-filter-card">
        <form className="rep-search-form" onSubmit={handleApply}>
          <input
            type="text"
            className="rep-search-input"
            placeholder="Search Ticket, ID"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search reports"
          />
          <button type="submit" className="rep-search-btn" aria-label="Search">
            <svg
              width={18}
              height={18}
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

        <div className="rep-filter-row" ref={filterRowRef}>
          <span className="rep-filter-label">Filter</span>

          <InlineDropdown
            label="Priority"
            value={draftFilters.priority}
            options={PRIORITY_OPTIONS}
            isOpen={openDropdown === "priority"}
            minWidth={116}
            onToggle={() =>
              setOpenDropdown((prev) =>
                prev === "priority" ? null : "priority"
              )
            }
            onSelect={(val) => {
              setDraftFilters((prev) => ({ ...prev, priority: val }));
              setOpenDropdown(null);
            }}
          />

          <InlineDropdown
            label="Status"
            value={draftFilters.status}
            options={STATUS_OPTIONS}
            isOpen={openDropdown === "status"}
            minWidth={122}
            onToggle={() =>
              setOpenDropdown((prev) => (prev === "status" ? null : "status"))
            }
            onSelect={(val) => {
              setDraftFilters((prev) => ({ ...prev, status: val }));
              setOpenDropdown(null);
            }}
          />

          <button
            type="button"
            className="rep-btn-pill-orange"
            onClick={() => handleApply()}
          >
            Apply Filter
          </button>

          <button
            type="button"
            className="rep-btn-pill-peach"
            onClick={handleReset}
          >
            Reset Filter
          </button>
        </div>
      </div>

      <div className="rep-table-card">
        <div className="rep-table-scroll">
          <table className="rep-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>User ID</th>
                <th>Name</th>
                <th>Issue</th>
                <th>Description</th>
                <th>Priority</th>
                <th>Status</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length > 0 ? (
                pagedRows.map((report) => {
                  const member = membersById.get(report.memberId);
                  return (
                    <tr key={report.id}>
                      <td>{report.ticket}</td>
                      <td>
                        <button
                          type="button"
                          className="rep-member-link"
                          disabled={!member}
                          onClick={() => navigate(`/members/${report.memberId}`)}
                        >
                          {report.memberId}
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="rep-member-link"
                          disabled={!member}
                          onClick={() => navigate(`/members/${report.memberId}`)}
                        >
                          {member?.name ?? "Unknown Member"}
                        </button>
                      </td>
                      <td>{report.issue}</td>
                      <td className="rep-desc-cell" title={report.description}>
                        {report.description}
                      </td>
                      <td>
                        <span
                          className={getPriorityBadgeClass(
                            report.priority ?? "Low"
                          )}
                        >
                          {report.priority ?? "Low"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={getStatusBadgeClass(
                            report.status ?? "In Process"
                          )}
                        >
                          {report.status ?? "In Process"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="rep-btn-view"
                          onClick={() => navigate(`/reports/${report.ticket}`)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="rep-empty-row">
                    No report tickets match your search or selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredReports.length > 0 ? (
        <div className="rep-pagination">
          <span className="rep-page-summary">
            Showing {startIndex}–{endIndex} of{" "}
            {filteredReports.length.toLocaleString("en-IN")}
          </span>
          <div className="rep-page-controls">
            <button
              type="button"
              className="rep-page-btn"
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
                <span key={`rep-gap-${idx}`} className="rep-page-ellipsis">
                  ...
                </span>
              ) : (
                <button
                  key={`rep-page-${item}`}
                  type="button"
                  className={`rep-page-btn${safePage === item ? " active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              className="rep-page-btn"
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
      ) : null}

      {toast ? <div className="rep-toast">{toast}</div> : null}
    </div>
  );
}
