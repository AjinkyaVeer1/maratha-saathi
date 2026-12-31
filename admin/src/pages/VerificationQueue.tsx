import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMembers } from "../context/MembersContext";
import type {
  MemberRecord,
  PlanType,
  VerificationStatus,
} from "../types/member";
import "../styles/verification.css";

type VerificationFilterKey = "All" | VerificationStatus;
type MatchAnswer = "yes" | "no" | null;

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

function getPlanBadgeClass(plan: PlanType): string {
  if (plan === "Gold") return "vq-badge vq-badge-gold";
  if (plan === "Silver") return "vq-badge vq-badge-silver";
  return "vq-badge vq-badge-free";
}

function getStatusBadgeMeta(status: VerificationStatus): {
  label: string;
  detailLabel: string;
  className: string;
} {
  if (status === "Verified") {
    return {
      label: "Verified",
      detailLabel: "ID Verified",
      className: "vq-badge vq-badge-green",
    };
  }
  if (status === "Pending") {
    return {
      label: "Pending",
      detailLabel: "ID Verification Pending",
      className: "vq-badge vq-badge-amber",
    };
  }
  return {
    label: "Not Submitted",
    detailLabel: "Document Not Submitted",
    className: "vq-badge vq-badge-red",
  };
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

function VerificationDetailView({ member }: { member: MemberRecord }) {
  const navigate = useNavigate();
  const { updateVerificationStatus } = useMembers();

  const verificationStatus: VerificationStatus =
    member.verificationStatus ?? "Not Submitted";
  const personal = member.personal ?? {};
  const educationProfession = member.educationProfession ?? {};
  const photos = Array.isArray(member.photos) ? member.photos : [];

  const [nameMatches, setNameMatches] = useState<MatchAnswer>(
    verificationStatus === "Verified" ? "yes" : null
  );
  const [dobMatches, setDobMatches] = useState<MatchAnswer>(
    verificationStatus === "Verified" ? "yes" : null
  );
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const statusMeta = getStatusBadgeMeta(verificationStatus);
  const hasDocument = verificationStatus !== "Not Submitted";
  const docUrl = photos[0]?.url ?? member.avatarUrl ?? null;

  const handleApprove = async () => {
    if (!hasDocument) return;
    if (nameMatches === "no" || dobMatches === "no") {
      setError(
        "Name or Date of Birth is marked as not matching. Update the check or reject with a reason."
      );
      return;
    }
    setError(null);
    await updateVerificationStatus(member.id, "Verified");
    setToast(`${member.name} approved and marked as Verified`);
  };

  const handleReject = async () => {
    if (!hasDocument) return;
    if (!reason.trim()) {
      setError("Please enter a rejection reason to send to the member.");
      return;
    }
    setError(null);
    await updateVerificationStatus(member.id, "Not Submitted", reason.trim());
    setToast(`Verification rejected for ${member.name}`);
  };

  return (
    <div className="vq-wrap">
      <button
        type="button"
        className="vq-back-btn"
        onClick={() => navigate("/verification")}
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
        <span>All Verifications</span>
      </button>

      <div className="vq-card vq-header-card">
        {member.avatarUrl ? (
          <img
            src={member.avatarUrl}
            alt={member.name}
            className="vq-avatar"
          />
        ) : (
          <div className="vq-avatar-fallback">{getInitials(member.name)}</div>
        )}

        <div className="vq-header-info">
          <h2 className="vq-name">{member.name}</h2>
          <p className="vq-meta">
            {member.id} &bull; {member.age ?? "--"} &bull;{" "}
            {member.city ?? "--"} &bull;{" "}
            {educationProfession.profession ?? "Not specified"} &bull; Managed
            by {member.managedBy ?? "Self"}
          </p>
          <div className="vq-badges">
            <span className={statusMeta.className}>
              {statusMeta.detailLabel}
            </span>
            <span className={getPlanBadgeClass(member.plan ?? "Free")}>
              {member.plan ?? "Free"}
            </span>
            <span
              className={
                member.accountStatus === "Active"
                  ? "vq-badge vq-badge-green"
                  : "vq-badge vq-badge-red"
              }
            >
              {member.accountStatus ?? "Active"}
            </span>
          </div>
        </div>
      </div>

      <div className="vq-detail-grid">
        <div className="vq-card">
          <h3 className="vq-doc-heading">Submitted Document</h3>
          <p className="vq-doc-type">
            {hasDocument ? "KYC Document" : "No Document Uploaded"}
          </p>

          <div className="vq-doc-frame">
            {hasDocument && docUrl ? (
              <>
                <img
                  src={docUrl}
                  alt={`${member.name} KYC document`}
                  className="vq-doc-img"
                />
                <div className="vq-doc-actions">
                  <button
                    type="button"
                    className="vq-icon-circle-btn"
                    onClick={() => setPreviewOpen(true)}
                    aria-label="Preview document"
                    title="Preview"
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
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </div>
              </>
            ) : (
              <div className="vq-doc-missing">
                <svg
                  width={36}
                  height={36}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="M8 10h8M8 14h5" />
                </svg>
                <span>
                  {hasDocument
                    ? "Document file is not available for preview."
                    : "This member has not submitted an ID document yet."}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="vq-card vq-review-card">
          <div className="vq-info-grid">
            <div className="vq-info-item">
              <span className="vq-info-label">Name on Profile</span>
              <span className="vq-info-value">{member.name}</span>
            </div>
            <div className="vq-info-item">
              <span className="vq-info-label">Date of Birth</span>
              <span className="vq-info-value">
                {personal.dob || "Not specified"}
              </span>
            </div>
            <div className="vq-info-item">
              <span className="vq-info-label">Mobile Number</span>
              <span className="vq-info-value">
                {personal.mobile || "Not specified"}
              </span>
            </div>
            <div className="vq-info-item">
              <span className="vq-info-label">Email</span>
              <span className="vq-info-value">
                {personal.email || "Not specified"}
              </span>
            </div>
          </div>

          <div className="vq-radio-grid">
            <div className="vq-radio-group">
              <span className="vq-info-label">
                Name Matches As Per Document
              </span>
              <div className="vq-radio-options">
                <label className="vq-radio-label">
                  <input
                    type="radio"
                    name="name-match"
                    checked={nameMatches === "yes"}
                    disabled={!hasDocument}
                    onChange={() => {
                      setNameMatches("yes");
                      setError(null);
                    }}
                  />
                  <span>Yes</span>
                </label>
                <label className="vq-radio-label">
                  <input
                    type="radio"
                    name="name-match"
                    checked={nameMatches === "no"}
                    disabled={!hasDocument}
                    onChange={() => setNameMatches("no")}
                  />
                  <span>No</span>
                </label>
              </div>
            </div>

            <div className="vq-radio-group">
              <span className="vq-info-label">
                Date of Birth Matches As Per Document
              </span>
              <div className="vq-radio-options">
                <label className="vq-radio-label">
                  <input
                    type="radio"
                    name="dob-match"
                    checked={dobMatches === "yes"}
                    disabled={!hasDocument}
                    onChange={() => {
                      setDobMatches("yes");
                      setError(null);
                    }}
                  />
                  <span>Yes</span>
                </label>
                <label className="vq-radio-label">
                  <input
                    type="radio"
                    name="dob-match"
                    checked={dobMatches === "no"}
                    disabled={!hasDocument}
                    onChange={() => setDobMatches("no")}
                  />
                  <span>No</span>
                </label>
              </div>
            </div>
          </div>

          <div className="vq-reason-wrap">
            <label htmlFor="vq-reject-reason" className="vq-info-label">
              Reason (sent to member if rejected)
            </label>
            <textarea
              id="vq-reject-reason"
              className="vq-textarea"
              placeholder="e.g. Image is blurry, please upload a clearer copy"
              disabled={!hasDocument}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
            />
          </div>

          {verificationStatus === "Verified" ? (
            <div className="vq-status-note success">
              This member&apos;s ID is verified. Enter a reason above to reject
              if re-verification is needed.
            </div>
          ) : null}

          {!hasDocument ? (
            <div className="vq-status-note warn">
              Waiting for the member to upload a valid government ID document.
            </div>
          ) : null}

          {error ? <p className="vq-error-text">{error}</p> : null}

          <div className="vq-action-row">
            <button
              type="button"
              className="vq-btn-reject"
              disabled={!hasDocument}
              onClick={() => {
                void handleReject();
              }}
            >
              Reject
            </button>
            <button
              type="button"
              className="vq-btn-approve"
              disabled={!hasDocument || verificationStatus === "Verified"}
              onClick={() => {
                void handleApprove();
              }}
            >
              {verificationStatus === "Verified"
                ? "Already Verified"
                : "Approve & mark verified"}
            </button>
          </div>
        </div>
      </div>

      {previewOpen && docUrl ? (
        <div
          className="vq-modal-backdrop"
          onClick={() => setPreviewOpen(false)}
        >
          <div className="vq-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vq-modal-header">
              <h3 className="vq-modal-title">
                KYC Document Preview &bull; {member.name} ({member.id})
              </h3>
              <button
                type="button"
                className="vq-modal-close"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
              >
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
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="vq-modal-body">
              <div className="vq-modal-doc-frame">
                <img
                  src={docUrl}
                  alt={`${member.name} KYC document`}
                  className="vq-doc-img"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? <div className="vq-toast">{toast}</div> : null}
    </div>
  );
}

export function VerificationQueue() {
  const { memberId } = useParams<{ memberId?: string }>();
  const navigate = useNavigate();
  const { members } = useMembers();
  const safeMembers = Array.isArray(members) ? members : [];

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<VerificationFilterKey>("All");
  const [page, setPage] = useState(1);

  const counts = useMemo(() => {
    let verified = 0;
    let pending = 0;
    let notSubmitted = 0;
    safeMembers.forEach((m) => {
      if (m?.verificationStatus === "Verified") verified += 1;
      else if (m?.verificationStatus === "Pending") pending += 1;
      else notSubmitted += 1;
    });
    return {
      All: safeMembers.length,
      Verified: verified,
      Pending: pending,
      "Not Submitted": notSubmitted,
    };
  }, [safeMembers]);

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return safeMembers.filter((member) => {
      const status = member?.verificationStatus ?? "Not Submitted";
      if (activeFilter !== "All" && status !== activeFilter) {
        return false;
      }
      if (query) {
        const matches =
          String(member?.id ?? "")
            .toLowerCase()
            .includes(query) ||
          String(member?.name ?? "")
            .toLowerCase()
            .includes(query) ||
          String(member?.subCaste ?? "")
            .toLowerCase()
            .includes(query) ||
          String(member?.city ?? "")
            .toLowerCase()
            .includes(query) ||
          String(member?.personal?.email ?? "")
            .toLowerCase()
            .includes(query);
        if (!matches) return false;
      }
      return true;
    });
  }, [safeMembers, activeFilter, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMembers.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMembers.slice(start, start + PAGE_SIZE);
  }, [filteredMembers, safePage]);

  if (memberId) {
    const selectedMember = safeMembers.find((item) => item.id === memberId);
    if (!selectedMember) {
      return (
        <div className="vq-wrap">
          <button
            type="button"
            className="vq-back-btn"
            onClick={() => navigate("/verification")}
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
            <span>All Verifications</span>
          </button>
          <div className="vq-card">Member not found.</div>
        </div>
      );
    }
    return (
      <VerificationDetailView
        key={selectedMember.id}
        member={selectedMember}
      />
    );
  }

  const startIndex =
    filteredMembers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredMembers.length);

  const filterTabs: ReadonlyArray<{
    key: VerificationFilterKey;
    label: string;
  }> = [
    { key: "All", label: `All ${counts.All.toLocaleString("en-IN")}` },
    {
      key: "Verified",
      label: `Verified ${counts.Verified.toLocaleString("en-IN")}`,
    },
    {
      key: "Pending",
      label: `Pending ${counts.Pending.toLocaleString("en-IN")}`,
    },
    {
      key: "Not Submitted",
      label: `Not Submitted ${counts["Not Submitted"].toLocaleString("en-IN")}`,
    },
  ];

  return (
    <div className="vq-wrap">
      <div className="vq-card vq-search-card">
        <form
          className="vq-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
          }}
        >
          <input
            type="text"
            className="vq-search-input"
            placeholder="Search members, ID, Payment, Tickets"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            aria-label="Search verification records"
          />
          <button type="submit" className="vq-search-btn" aria-label="Search">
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
      </div>

      <div className="vq-tabs-row" role="tablist" aria-label="Verification status">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeFilter === tab.key}
            className={`vq-tab-pill${activeFilter === tab.key ? " active" : ""}`}
            onClick={() => {
              setActiveFilter(tab.key);
              setPage(1);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="vq-table-card">
        <div className="vq-table-scroll">
          <table className="vq-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Name</th>
                <th>Age</th>
                <th>Gender</th>
                <th>Managed By</th>
                <th>Sub Caste</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Profile</th>
                <th>Joined</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length > 0 ? (
                pagedRows.map((member) => {
                  const statusMeta = getStatusBadgeMeta(
                    member.verificationStatus ?? "Not Submitted"
                  );
                  return (
                    <tr key={member.id}>
                      <td>{member.id}</td>
                      <td>{member.name}</td>
                      <td>{member.age ?? "--"}</td>
                      <td>{member.gender ?? "--"}</td>
                      <td>{member.managedBy ?? "Self"}</td>
                      <td>{member.subCaste ?? "—"}</td>
                      <td>
                        <span className={getPlanBadgeClass(member.plan ?? "Free")}>
                          {member.plan ?? "Free"}
                        </span>
                      </td>
                      <td>
                        <span className={statusMeta.className}>
                          {statusMeta.label}
                        </span>
                      </td>
                      <td>{Number(member.profileCompletion ?? 0)}%</td>
                      <td>{member.joined ?? "—"}</td>
                      <td>
                        <button
                          type="button"
                          className="vq-btn-view"
                          onClick={() =>
                            navigate(`/verification/${member.id}`)
                          }
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={11} className="vq-empty-row">
                    No members match your search or selected status.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredMembers.length > 0 ? (
        <div className="vq-pagination">
          <span className="vq-page-summary">
            Showing {startIndex}–{endIndex} of{" "}
            {filteredMembers.length.toLocaleString("en-IN")}
          </span>
          <div className="vq-page-controls">
            <button
              type="button"
              className="vq-page-btn"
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
                <span key={`vq-gap-${idx}`} className="vq-page-ellipsis">
                  ...
                </span>
              ) : (
                <button
                  key={`vq-page-${item}`}
                  type="button"
                  className={`vq-page-btn${safePage === item ? " active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              className="vq-page-btn"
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
    </div>
  );
}
