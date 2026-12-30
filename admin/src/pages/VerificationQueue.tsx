import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiClient, getApiErrorMessage } from "../api/client";
import { useMembers } from "../context/MembersContext";
import type {
  MemberRecord,
  PlanType,
  VerificationStatus,
} from "../types/member";
import "../styles/verification.css";

type VerificationFilterKey = "All" | VerificationStatus;
type MatchAnswer = "yes" | "no" | null;

interface KycQueueItem {
  id: string;
  name: string;
  mobile: string;
  city: string | null;
  plan: PlanType;
  verification_status: VerificationStatus;
  kyc_document_type: string | null;
  kyc_submitted_at: string | null;
  kyc_reject_reason: string | null;
  kyc_media_id: string | null;
}

const PAGE_SIZE = 8;

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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

function buildEmptyMember(item: KycQueueItem): MemberRecord {
  return {
    id: item.id,
    name: item.name,
    age: 0,
    gender: "Male",
    managedBy: "Self",
    subCaste: "",
    city: item.city ?? "",
    plan: item.plan,
    verificationStatus: item.verification_status,
    accountStatus: "Active",
    profileCompletion: 0,
    joined: item.kyc_submitted_at ?? "",
    avatarUrl: null,
    about: "",
    personal: {
      mobile: item.mobile,
      email: "",
      dob: "",
      timeOfBirth: "",
      placeOfBirth: "",
      maritalStatus: "",
      bloodGroup: "",
      complexion: "",
      height: "",
      weight: "",
      manglik: "",
      physicalDisability: "",
      diet: "",
      spectacles: "",
    },
    address: {
      country: "",
      state: "",
      city: item.city ?? "",
      landmark: "",
      houseFlatNo: "",
      pincode: "",
    },
    family: {
      fatherName: "",
      motherName: "",
      parentMobile: "",
      brothers: "",
      sisters: "",
      nativeRegion: "",
      nativeVillage: "",
      wealth: "",
      relatives: "",
    },
    educationProfession: {
      education: "",
      profession: "",
      jobLocation: "",
      annualIncome: "",
    },
    photos: [],
    expectations: {
      age: "",
      height: "",
      diet: "",
      maritalStatus: "",
      caste: "",
      manglik: "",
      preferredCountry: "",
      preferredCity: "",
      education: "",
      earning: "",
    },
    subscriptions: [],
    requests: [],
    requestTotals: { Accepted: 0, Received: 0, Sent: 0, Declined: 0 },
  };
}

function VerificationDetailView({
  member,
  kycItem,
  onUpdated,
}: {
  member: MemberRecord;
  kycItem?: KycQueueItem;
  onUpdated: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const { updateVerificationStatus } = useMembers();

  const [nameMatches, setNameMatches] = useState<MatchAnswer>(
    member.verificationStatus === "Verified" ? "yes" : null
  );
  const [dobMatches, setDobMatches] = useState<MatchAnswer>(
    member.verificationStatus === "Verified" ? "yes" : null
  );
  const [reason, setReason] = useState(kycItem?.kyc_reject_reason ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [docObjectUrl, setDocObjectUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const mediaId = kycItem?.kyc_media_id ?? null;
  const hasDocument = Boolean(mediaId);
  const docType = kycItem?.kyc_document_type || "KYC Document";
  const statusMeta = getStatusBadgeMeta(member.verificationStatus);

  useEffect(() => {
    if (!mediaId) {
      setDocObjectUrl(null);
      return;
    }

    let active = true;
    let createdUrl: string | null = null;

    apiClient
      .get<Blob>(`/media/object/${mediaId}`, { responseType: "blob" })
      .then((res) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(res.data);
        setDocObjectUrl(createdUrl);
      })
      .catch(() => {
        if (active) setDocObjectUrl(null);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [mediaId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleDownload = async () => {
    if (!mediaId) return;
    try {
      const res = await apiClient.get<Blob>(`/media/object/${mediaId}`, {
        responseType: "blob",
      });
      const ext = res.data.type.includes("png")
        ? "png"
        : res.data.type.includes("webp")
          ? "webp"
          : "jpg";
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${member.id}-kyc.${ext}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setToast("KYC document downloaded");
    } catch (err) {
      setToast(getApiErrorMessage(err, "Failed to download KYC document."));
    }
  };

  const handleApprove = async () => {
    if (!hasDocument) return;
    if (nameMatches === "no" || dobMatches === "no") {
      setError(
        "Name or Date of Birth is marked as not matching. Update the check or reject with a reason."
      );
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await updateVerificationStatus(member.id, "Verified");
      await onUpdated();
      setToast(`${member.name} approved and marked as Verified`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to approve verification."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!hasDocument) return;
    if (!reason.trim()) {
      setError("Please enter a rejection reason to send to the member.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await updateVerificationStatus(member.id, "Not Submitted", reason.trim());
      await onUpdated();
      setToast(`Verification rejected for ${member.name}`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to reject verification."));
    } finally {
      setSubmitting(false);
    }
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
            {member.id} &bull; {member.age || "--"} &bull;{" "}
            {member.city || "--"} &bull;{" "}
            {member.educationProfession.profession || "--"} &bull; Managed by{" "}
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
        <div className="vq-card">
          <h3 className="vq-doc-heading">Submitted Document</h3>
          <p className="vq-doc-type">
            {hasDocument ? docType : "No Document Uploaded"}
          </p>

          <div className="vq-doc-frame">
            {hasDocument && docObjectUrl ? (
              <>
                <img
                  src={docObjectUrl}
                  alt={`${member.name} ${docType}`}
                  className="vq-photo-img"
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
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
                <span>
                  {hasDocument
                    ? "Loading uploaded ID document..."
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
              <span className="vq-info-label">Document Type</span>
              <span className="vq-info-value">{docType}</span>
            </div>
            <div className="vq-info-item">
              <span className="vq-info-label">Submitted At</span>
              <span className="vq-info-value">
                {kycItem?.kyc_submitted_at || "Not submitted"}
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
              disabled={!hasDocument || submitting}
              onClick={handleReject}
            >
              Reject
            </button>
            <button
              type="button"
              className="vq-btn-approve"
              disabled={
                !hasDocument ||
                submitting ||
                member.verificationStatus === "Verified"
              }
              onClick={handleApprove}
            >
              {member.verificationStatus === "Verified"
                ? "Already Verified"
                : submitting
                  ? "Saving..."
                  : "Approve & mark verified"}
            </button>
          </div>
        </div>
      </div>

      {previewOpen && docObjectUrl ? (
        <div
          className="vq-modal-backdrop"
          onClick={() => setPreviewOpen(false)}
        >
          <div className="vq-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vq-modal-header">
              <h3 className="vq-modal-title">
                {docType} Preview &bull; {member.name} ({member.id})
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
                  src={docObjectUrl}
                  alt={`${member.name} ${docType}`}
                  style={{ width: "100%", height: "auto", display: "block" }}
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
  const { members, refreshAll } = useMembers();

  const [queueItems, setQueueItems] = useState<KycQueueItem[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<VerificationFilterKey>("Pending");
  const [page, setPage] = useState(1);

  const loadQueue = async (statusFilter: VerificationFilterKey) => {
    setLoadingQueue(true);
    try {
      const targetStatus = statusFilter === "All" ? "Pending" : statusFilter;
      const res = await apiClient.get<{ items?: KycQueueItem[] }>(
        `/admin/verification?status=${encodeURIComponent(targetStatus)}`
      );
      setQueueItems(res.data.items ?? []);
    } catch {
      setQueueItems([]);
    } finally {
      setLoadingQueue(false);
    }
  };

  useEffect(() => {
    void loadQueue(activeFilter);
  }, [activeFilter]);

  const membersById = useMemo(() => {
    const map = new Map<string, MemberRecord>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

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

  const rows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const source =
      activeFilter === "All"
        ? members.map((m) => ({
            kyc: undefined as KycQueueItem | undefined,
            member: m,
          }))
        : queueItems.map((item) => ({
            kyc: item,
            member: membersById.get(item.id) ?? buildEmptyMember(item),
          }));

    return source.filter(({ member }) => {
      if (!query) return true;
      return (
        member.id.toLowerCase().includes(query) ||
        member.name.toLowerCase().includes(query) ||
        member.city.toLowerCase().includes(query) ||
        member.personal.mobile.toLowerCase().includes(query)
      );
    });
  }, [activeFilter, members, membersById, queueItems, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return rows.slice(start, start + PAGE_SIZE);
  }, [rows, safePage]);

  if (memberId) {
    const kycMatch = queueItems.find((item) => item.id === memberId);
    const memberMatch = membersById.get(memberId);

    if (!memberMatch && !kycMatch) {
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

    const resolvedMember = memberMatch ?? buildEmptyMember(kycMatch!);

    return (
      <VerificationDetailView
        key={resolvedMember.id}
        member={resolvedMember}
        kycItem={kycMatch}
        onUpdated={async () => {
          await Promise.all([refreshAll(), loadQueue(activeFilter)]);
        }}
      />
    );
  }

  const startIndex = rows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, rows.length);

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
              {loadingQueue && pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="vq-empty-row">
                    Loading verification queue...
                  </td>
                </tr>
              ) : pagedRows.length > 0 ? (
                pagedRows.map(({ member }) => {
                  const statusMeta = getStatusBadgeMeta(
                    member.verificationStatus
                  );
                  return (
                    <tr key={member.id}>
                      <td>{member.id}</td>
                      <td>{member.name}</td>
                      <td>{member.age || "--"}</td>
                      <td>{member.gender}</td>
                      <td>{member.managedBy}</td>
                      <td>{member.subCaste || "--"}</td>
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
                      <td>
                        {typeof member.profileCompletion === "number"
                          ? `${member.profileCompletion}%`
                          : "--"}
                      </td>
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

      {rows.length > 0 ? (
        <div className="vq-pagination">
          <span className="vq-page-summary">
            Showing {startIndex}–{endIndex} of{" "}
            {rows.length.toLocaleString("en-IN")}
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