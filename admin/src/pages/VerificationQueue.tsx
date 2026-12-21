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

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getMockPanNumber(memberId: string): string {
  const digits = memberId.replace(/\D/g, "").slice(-4).padStart(4, "0");
  return `ABCDE${digits}F`;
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

function buildSamplePanSvg(member: MemberRecord, panNumber: string): string {
  const safeName = member.name.replace(/[<>&"]/g, "");
  const safeDob = member.personal.dob.replace(/[<>&"]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#bfe3f7"/>
        <stop offset="50%" stop-color="#dcf0fb"/>
        <stop offset="100%" stop-color="#a6d5f1"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" rx="20" fill="url(#bg)"/>
    <text x="40" y="64" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#132536">INCOME TAX DEPARTMENT</text>
    <text x="760" y="64" text-anchor="end" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#132536">GOVT. OF INDIA</text>
    <line x1="40" y1="86" x2="760" y2="86" stroke="#132536" stroke-opacity="0.25" stroke-width="2"/>
    <text x="400" y="128" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" font-weight="700" fill="#1a3a54">PERMANENT ACCOUNT NUMBER CARD (SAMPLE PREVIEW)</text>
    <text x="40" y="210" font-family="Arial,sans-serif" font-size="16" fill="#2c4c68">Name</text>
    <text x="40" y="242" font-family="Arial,sans-serif" font-size="26" font-weight="700" fill="#0e1e2e">${safeName.toUpperCase()}</text>
    <text x="40" y="302" font-family="Arial,sans-serif" font-size="16" fill="#2c4c68">Date of Birth</text>
    <text x="40" y="332" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#0e1e2e">${safeDob}</text>
    <text x="40" y="394" font-family="Arial,sans-serif" font-size="16" fill="#2c4c68">PAN Number</text>
    <text x="40" y="432" font-family="Arial,sans-serif" font-size="34" font-weight="800" fill="#0d1f30" letter-spacing="3">${panNumber}</text>
    <rect x="570" y="160" width="180" height="215" rx="10" fill="#d9eaf5" stroke="#ffffff" stroke-width="4"/>
    <text x="660" y="280" text-anchor="middle" font-family="Arial,sans-serif" font-size="48" font-weight="700" fill="#2b4c6b">${getInitials(member.name)}</text>
    <text x="400" y="476" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" fill="#2c4c68">Mock preview for admin verification UI — replace with uploaded KYC file from backend</text>
  </svg>`;
}

function SamplePanCard({
  member,
  panNumber,
}: {
  member: MemberRecord;
  panNumber: string;
}) {
  return (
    <div className="vq-pan-card">
      <div className="vq-pan-watermark">SAMPLE</div>

      <div>
        <div className="vq-pan-top">
          <div className="vq-pan-dept">
            <strong>INCOME TAX DEPARTMENT</strong>
            <span>KYC Sample Preview</span>
          </div>
          <div className="vq-pan-dept" style={{ textAlign: "right" }}>
            <strong>GOVT. OF INDIA</strong>
            <span>{member.id}</span>
          </div>
        </div>
        <div className="vq-pan-title">PERMANENT ACCOUNT NUMBER CARD</div>
      </div>

      <div className="vq-pan-body">
        <div className="vq-pan-fields">
          <div>
            <span className="vq-pan-field-label">Name</span>
            <span className="vq-pan-field-val">
              {member.name.toUpperCase()}
            </span>
          </div>
          <div>
            <span className="vq-pan-field-label">Date of Birth</span>
            <span className="vq-pan-field-val">{member.personal.dob}</span>
          </div>
          <div>
            <span className="vq-pan-field-label">PAN Number</span>
            <span className="vq-pan-number">{panNumber}</span>
          </div>
        </div>

        <div className="vq-pan-photo">
          {member.avatarUrl ? (
            <img src={member.avatarUrl} alt={member.name} />
          ) : (
            getInitials(member.name)
          )}
        </div>
      </div>

      <div className="vq-pan-bottom">
        <div className="vq-pan-qr" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="100%" height="100%" fill="#132536">
            <rect x="1" y="1" width="7" height="7" />
            <rect x="2.5" y="2.5" width="4" height="4" fill="#fff" />
            <rect x="3.5" y="3.5" width="2" height="2" />
            <rect x="16" y="1" width="7" height="7" />
            <rect x="17.5" y="2.5" width="4" height="4" fill="#fff" />
            <rect x="18.5" y="3.5" width="2" height="2" />
            <rect x="1" y="16" width="7" height="7" />
            <rect x="2.5" y="17.5" width="4" height="4" fill="#fff" />
            <rect x="3.5" y="18.5" width="2" height="2" />
            <rect x="10" y="2" width="2" height="2" />
            <rect x="13" y="4" width="2" height="4" />
            <rect x="10" y="10" width="4" height="4" />
            <rect x="16" y="12" width="3" height="2" />
            <rect x="20" y="16" width="3" height="3" />
            <rect x="11" y="17" width="3" height="6" />
            <rect x="16" y="19" width="2" height="4" />
          </svg>
        </div>
        <span className="vq-pan-sign">
          {member.name.split(/\s+/)[0]} {member.name.split(/\s+/)[1]?.[0] ?? ""}.
        </span>
      </div>
    </div>
  );
}

function VerificationDetailView({ member }: { member: MemberRecord }) {
  const navigate = useNavigate();
  const { updateVerificationStatus } = useMembers();

  const [nameMatches, setNameMatches] = useState<MatchAnswer>(
    member.verificationStatus === "Verified" ? "yes" : null
  );
  const [dobMatches, setDobMatches] = useState<MatchAnswer>(
    member.verificationStatus === "Verified" ? "yes" : null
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

  const statusMeta = getStatusBadgeMeta(member.verificationStatus);
  const hasDocument = member.verificationStatus !== "Not Submitted";
  const panNumber = getMockPanNumber(member.id);

  const handleDownload = () => {
    const svgContent = buildSamplePanSvg(member, panNumber);
    const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${member.id}-pan-preview.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setToast("Sample document downloaded");
  };

  const handleApprove = () => {
    if (!hasDocument) return;
    if (nameMatches === "no" || dobMatches === "no") {
      setError(
        "Name or Date of Birth is marked as not matching. Update the check or reject with a reason."
      );
      return;
    }
    setError(null);
    updateVerificationStatus(member.id, "Verified");
    setToast(`${member.name} approved and marked as Verified`);
  };

  const handleReject = () => {
    if (!hasDocument) return;
    if (!reason.trim()) {
      setError("Please enter a rejection reason to send to the member.");
      return;
    }
    setError(null);
    updateVerificationStatus(member.id, "Not Submitted");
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
            {member.id} &bull; {member.age} &bull; {member.city} &bull;{" "}
            {member.educationProfession.profession} &bull; Managed by{" "}
            {member.managedBy}
          </p>
          <div className="vq-badges">
            <span className={statusMeta.className}>
              {statusMeta.detailLabel}
            </span>
            <span className={getPlanBadgeClass(member.plan)}>
              {member.plan}
            </span>
            <span
              className={
                member.accountStatus === "Active"
                  ? "vq-badge vq-badge-green"
                  : "vq-badge vq-badge-red"
              }
            >
              {member.accountStatus}
            </span>
          </div>
        </div>
      </div>

      <div className="vq-detail-grid">
        {/* Left card: Submitted Document */}
        <div className="vq-card">
          <h3 className="vq-doc-heading">Submitted Document</h3>
          <p className="vq-doc-type">
            {hasDocument ? "PAN Card" : "No Document Uploaded"}
          </p>

          <div className="vq-doc-frame">
            {hasDocument ? (
              <>
                <SamplePanCard member={member} panNumber={panNumber} />
                <div className="vq-doc-actions">
                  <button
                    type="button"
                    className="vq-icon-circle-btn"
                    onClick={handleDownload}
                    aria-label="Download document"
                    title="Download"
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
                      <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                    </svg>
                  </button>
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
                <span>This member has not submitted an ID document yet.</span>
              </div>
            )}
          </div>

          {hasDocument ? (
            <p className="vq-doc-sample-note">
              Sample preview rendered for demo — connect to uploaded KYC media
              URLs once the backend endpoint is ready.
            </p>
          ) : null}
        </div>

        {/* Right card: Verification Checklist & Actions */}
        <div className="vq-card vq-review-card">
          <div className="vq-info-grid">
            <div className="vq-info-item">
              <span className="vq-info-label">Name on Profile</span>
              <span className="vq-info-value">{member.name}</span>
            </div>
            <div className="vq-info-item">
              <span className="vq-info-label">Date of Birth</span>
              <span className="vq-info-value">{member.personal.dob}</span>
            </div>
            <div className="vq-info-item">
              <span className="vq-info-label">PAN Card Number</span>
              <span className="vq-info-value">
                {hasDocument ? panNumber : "Not submitted"}
              </span>
            </div>
            <div className="vq-info-item">
              <span className="vq-info-label">Mobile Number</span>
              <span className="vq-info-value">{member.personal.mobile}</span>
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

          {member.verificationStatus === "Verified" ? (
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
              onClick={handleReject}
            >
              Reject
            </button>
            <button
              type="button"
              className="vq-btn-approve"
              disabled={
                !hasDocument || member.verificationStatus === "Verified"
              }
              onClick={handleApprove}
            >
              {member.verificationStatus === "Verified"
                ? "Already Verified"
                : "Approve & mark verified"}
            </button>
          </div>
        </div>
      </div>

      {previewOpen ? (
        <div
          className="vq-modal-backdrop"
          onClick={() => setPreviewOpen(false)}
        >
          <div className="vq-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vq-modal-header">
              <h3 className="vq-modal-title">
                PAN Card Preview &bull; {member.name} ({member.id})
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
                <SamplePanCard member={member} panNumber={panNumber} />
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

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<VerificationFilterKey>("All");
  const [page, setPage] = useState(1);

  const counts = useMemo(() => {
    let verified = 0;
    let pending = 0;
    let notSubmitted = 0;
    members.forEach((m) => {
      if (m.verificationStatus === "Verified") verified += 1;
      else if (m.verificationStatus === "Pending") pending += 1;
      else notSubmitted += 1;
    });
    return {
      All: members.length,
      Verified: verified,
      Pending: pending,
      "Not Submitted": notSubmitted,
    };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return members.filter((member) => {
      if (
        activeFilter !== "All" &&
        member.verificationStatus !== activeFilter
      ) {
        return false;
      }
      if (query) {
        const matches =
          member.id.toLowerCase().includes(query) ||
          member.name.toLowerCase().includes(query) ||
          member.subCaste.toLowerCase().includes(query) ||
          member.city.toLowerCase().includes(query) ||
          member.personal.email.toLowerCase().includes(query);
        if (!matches) return false;
      }
      return true;
    });
  }, [members, activeFilter, searchQuery]);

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
    const selectedMember = members.find((item) => item.id === memberId);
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
                    member.verificationStatus
                  );
                  return (
                    <tr key={member.id}>
                      <td>{member.id}</td>
                      <td>{member.name}</td>
                      <td>{member.age}</td>
                      <td>{member.gender}</td>
                      <td>{member.managedBy}</td>
                      <td>{member.subCaste}</td>
                      <td>
                        <span className={getPlanBadgeClass(member.plan)}>
                          {member.plan}
                        </span>
                      </td>
                      <td>
                        <span className={statusMeta.className}>
                          {statusMeta.label}
                        </span>
                      </td>
                      <td>{member.profileCompletion}%</td>
                      <td>{member.joined}</td>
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