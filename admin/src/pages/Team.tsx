import { type FormEvent, useEffect, useId, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "../api/client";
import {
  type PermissionLevel,
  type TeamMemberRecord,
  type TeamPermissions,
  type TeamRole,
  useMembers,
} from "../context/MembersContext";
import "../styles/team.css";

type PermissionKey = keyof TeamPermissions;

const ROLE_OPTIONS: readonly TeamRole[] = [
  "Super Admin",
  "Admin",
  "Support",
  "Finance",
];

const PERMISSION_LEVELS: readonly PermissionLevel[] = [
  "None",
  "View",
  "Manage",
];

const PERMISSION_GROUPS: ReadonlyArray<{
  key: PermissionKey;
  label: string;
  chipLabel: string;
}> = [
  { key: "usersProfile", label: "Users & Profile", chipLabel: "Users" },
  { key: "verification", label: "Verification", chipLabel: "Verifications" },
  {
    key: "subscriptionPayment",
    label: "Subscription & Payment",
    chipLabel: "Subscriptions & Payments",
  },
  {
    key: "blogsNotification",
    label: "Blogs & Notification",
    chipLabel: "Blogs & Notifications",
  },
  { key: "reports", label: "Reports", chipLabel: "Reports" },
  { key: "masterData", label: "Master Data", chipLabel: "Master Data" },
];

const EMPTY_PERMISSIONS: TeamPermissions = {
  usersProfile: "None",
  verification: "None",
  subscriptionPayment: "None",
  blogsNotification: "None",
  reports: "None",
  masterData: "None",
};

const PAGE_SIZE = 8;

function getDefaultPermissionsForRole(role: TeamRole): TeamPermissions {
  if (role === "Super Admin" || role === "Admin") {
    return {
      usersProfile: "Manage",
      verification: "Manage",
      subscriptionPayment: "Manage",
      blogsNotification: "Manage",
      reports: "Manage",
      masterData: "Manage",
    };
  }
  if (role === "Support") {
    return {
      usersProfile: "View",
      verification: "Manage",
      subscriptionPayment: "None",
      blogsNotification: "None",
      reports: "Manage",
      masterData: "None",
    };
  }
  return {
    usersProfile: "None",
    verification: "None",
    subscriptionPayment: "Manage",
    blogsNotification: "None",
    reports: "None",
    masterData: "None",
  };
}

function getAccessBadges(member: TeamMemberRecord): string[] {
  const levels = Object.values(member.permissions);
  if (
    member.role === "Super Admin" ||
    member.role === "Admin" ||
    levels.every((lvl) => lvl === "Manage")
  ) {
    return ["All System Access"];
  }

  const badges: string[] = [];
  if (member.permissions.subscriptionPayment !== "None") {
    badges.push("Subscriptions", "Payments");
  }
  if (member.permissions.verification !== "None") {
    badges.push("Verifications");
  }
  if (member.permissions.reports !== "None") {
    badges.push("Reports");
  }
  if (member.permissions.usersProfile !== "None") {
    badges.push("Users");
  }
  if (member.permissions.blogsNotification !== "None") {
    badges.push("Blogs & Alerts");
  }
  if (member.permissions.masterData !== "None") {
    badges.push("Master Data");
  }

  return badges.length > 0 ? badges : ["No Access"];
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

interface TeamFormViewProps {
  existingMember?: TeamMemberRecord;
  onComplete: (message: string) => void;
}

function TeamFormView({ existingMember, onComplete }: TeamFormViewProps) {
  const navigate = useNavigate();
  const idPrefix = useId();
  const {
    teamMembers,
    addTeamMember,
    updateTeamMember,
    toggleTeamMemberStatus,
  } = useMembers();

  const isEditing = Boolean(existingMember);

  const [name, setName] = useState(existingMember?.name ?? "");
  const [mobile, setMobile] = useState(existingMember?.mobile ?? "");
  const [email, setEmail] = useState(existingMember?.email ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<TeamRole | "">(existingMember?.role ?? "");
  const [permissions, setPermissions] = useState<TeamPermissions>(
    existingMember ? { ...existingMember.permissions } : { ...EMPTY_PERMISSIONS }
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleRoleChange = (nextRole: string) => {
    const typedRole = nextRole as TeamRole | "";
    setRole(typedRole);
    setError(null);
    if (typedRole) {
      setPermissions(getDefaultPermissionsForRole(typedRole));
    }
  };

  const handlePermissionChange = (
    key: PermissionKey,
    level: PermissionLevel
  ) => {
    setPermissions((prev) => ({ ...prev, [key]: level }));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const digitsMobile = mobile.replace(/\D/g, "");
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setError("Please enter the team member's full name.");
      return;
    }
    if (digitsMobile.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (!role) {
      setError("Please select a role before saving.");
      return;
    }
    if (!isEditing && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    const duplicate = teamMembers.some(
      (item) =>
        item.email.toLowerCase() === trimmedEmail &&
        item.id !== existingMember?.id
    );
    if (duplicate) {
      setError("A team member with this email address already exists.");
      return;
    }

    setSaving(true);
    try {
      if (existingMember) {
        await updateTeamMember(existingMember.id, {
          name: trimmedName,
          mobile: digitsMobile.slice(-10),
          email: trimmedEmail,
          role,
          permissions,
        });
        onComplete(`Updated ${trimmedName}'s role and access`);
      } else {
        await addTeamMember({
          name: trimmedName,
          mobile: digitsMobile.slice(-10),
          email: trimmedEmail,
          password,
          role,
          permissions,
        });
        onComplete(`Added ${trimmedName} to the team`);
      }
      navigate("/teams");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to save team member."));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!existingMember || existingMember.role === "Super Admin") return;
    setSaving(true);
    try {
      const nextStatus = await toggleTeamMemberStatus(existingMember.id);
      if (nextStatus) {
        onComplete(`${existingMember.name} marked ${nextStatus}`);
        navigate("/teams");
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update team status."));
    } finally {
      setSaving(false);
    }
  };

  const nameId = `${idPrefix}-name`;
  const mobileId = `${idPrefix}-mobile`;
  const emailId = `${idPrefix}-email`;
  const passwordId = `${idPrefix}-password`;
  const roleId = `${idPrefix}-role`;

  return (
    <div className="tm-wrap">
      <button
        type="button"
        className="tm-back-btn"
        onClick={() => navigate("/teams")}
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
        <span>Team</span>
      </button>

      <form className="tm-card tm-form-card" onSubmit={handleSubmit} noValidate>
        <div className="tm-form-header">
          <h2 className="tm-form-title">
            {isEditing ? "Team Member Access" : "Add Member"}
          </h2>

          {existingMember ? (
            <div className="tm-form-meta">
              <span>{existingMember.lastActive}</span>
              <span
                className={
                  existingMember.status === "Active"
                    ? "tm-badge tm-badge-green"
                    : "tm-badge tm-badge-red"
                }
              >
                {existingMember.status}
              </span>
            </div>
          ) : (
            <span className="tm-form-meta">Team</span>
          )}
        </div>

        <div className="tm-fields-grid">
          <div className="tm-field">
            <label htmlFor={nameId} className="tm-label">
              Full Name<span className="tm-required">*</span>
            </label>
            <input
              id={nameId}
              type="text"
              className="tm-input"
              placeholder="Enter Full Name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
            />
          </div>

          <div className="tm-field">
            <label htmlFor={mobileId} className="tm-label">
              Mobile No.<span className="tm-required">*</span>
            </label>
            <input
              id={mobileId}
              type="tel"
              className="tm-input"
              placeholder="Enter Mobile No."
              value={mobile}
              onChange={(e) => {
                setMobile(e.target.value);
                setError(null);
              }}
            />
          </div>

          <div className="tm-field">
            <label htmlFor={emailId} className="tm-label">
              Work Email<span className="tm-required">*</span>
            </label>
            <input
              id={emailId}
              type="email"
              className="tm-input"
              placeholder="Name@marathasaathi.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
            />
          </div>

          <div className="tm-field">
            <label htmlFor={roleId} className="tm-label">
              Select Role<span className="tm-required">*</span>
            </label>
            <div className="tm-select-wrap">
              <select
                id={roleId}
                className="tm-select"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value)}
              >
                <option value="">Select</option>
                {ROLE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <span className="tm-select-chevron" aria-hidden="true">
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
          </div>

          {!isEditing ? (
            <div className="tm-field">
              <label htmlFor={passwordId} className="tm-label">
                Initial Password<span className="tm-required">*</span>
              </label>
              <input
                id={passwordId}
                type="password"
                className="tm-input"
                placeholder="Min 8 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
              />
            </div>
          ) : null}
        </div>

        <div className="tm-perm-grid">
          {PERMISSION_GROUPS.map((group) => {
            const labelId = `${idPrefix}-${group.key}-label`;
            return (
              <div
                key={group.key}
                className="tm-perm-card"
                role="radiogroup"
                aria-labelledby={labelId}
              >
                <span id={labelId} className="tm-perm-title">
                  {group.label}
                </span>
                <div className="tm-perm-options">
                  {PERMISSION_LEVELS.map((level) => (
                    <label key={level} className="tm-radio-label">
                      <input
                        type="radio"
                        name={`${idPrefix}-${group.key}`}
                        checked={permissions[group.key] === level}
                        onChange={() =>
                          handlePermissionChange(group.key, level)
                        }
                      />
                      <span>{level}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {error ? <p className="tm-error-text">{error}</p> : null}

        <div className="tm-form-footer">
          <div className="tm-form-actions">
            <button
              type="button"
              className="tm-btn-cancel"
              onClick={() => navigate("/teams")}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="tm-btn-invite"
              disabled={saving}
            >
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Invite"}
            </button>
          </div>

          {existingMember ? (
            <button
              type="button"
              className={`tm-btn-status-toggle ${
                existingMember.status === "Active" ? "deactivate" : "activate"
              }`}
              disabled={saving || existingMember.role === "Super Admin"}
              title={
                existingMember.role === "Super Admin"
                  ? "Super Admin cannot be deactivated"
                  : undefined
              }
              onClick={handleToggleStatus}
            >
              {existingMember.status === "Active"
                ? "Deactivate Account"
                : "Activate Account"}
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}

interface TeamProps {
  mode?: "list" | "new" | "detail";
}

export function Team({ mode = "list" }: TeamProps) {
  const { teamId } = useParams<{ teamId?: string }>();
  const navigate = useNavigate();
  const { teamMembers, loading } = useMembers();

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return teamMembers;

    return teamMembers.filter(
      (member) =>
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.mobile.toLowerCase().includes(query) ||
        member.role.toLowerCase().includes(query) ||
        member.id.toLowerCase().includes(query)
    );
  }, [teamMembers, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedMembers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMembers.slice(start, start + PAGE_SIZE);
  }, [filteredMembers, safePage]);

  if (mode === "new") {
    return (
      <>
        <TeamFormView key="new-team-member" onComplete={setToast} />
        {toast ? <div className="tm-toast">{toast}</div> : null}
      </>
    );
  }

  if (mode === "detail" || teamId) {
    const selectedMember = teamMembers.find((item) => item.id === teamId);
    if (!selectedMember) {
      return (
        <div className="tm-wrap">
          <button
            type="button"
            className="tm-back-btn"
            onClick={() => navigate("/teams")}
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
            <span>Team</span>
          </button>
          <div className="tm-card">
            {loading ? "Loading team member..." : "Team member not found."}
          </div>
          {toast ? <div className="tm-toast">{toast}</div> : null}
        </div>
      );
    }

    return (
      <>
        <TeamFormView
          key={selectedMember.id}
          existingMember={selectedMember}
          onComplete={setToast}
        />
        {toast ? <div className="tm-toast">{toast}</div> : null}
      </>
    );
  }

  const startIndex =
    filteredMembers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredMembers.length);

  return (
    <div className="tm-wrap">
      <div className="tm-card tm-toolbar-card">
        <form
          className="tm-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
          }}
        >
          <input
            type="text"
            className="tm-search-input"
            placeholder="Search name, email, mobile, role"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            aria-label="Search team members"
          />
          <button type="submit" className="tm-search-btn" aria-label="Search">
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

        <button
          type="button"
          className="tm-btn-add"
          onClick={() => navigate("/teams/new")}
        >
          Add New
        </button>
      </div>

      <div className="tm-table-card">
        <div className="tm-table-scroll">
          <table className="tm-table">
            <thead>
              <tr>
                <th>Sr. No</th>
                <th>Member</th>
                <th>Role</th>
                <th>Mobile</th>
                <th>Email</th>
                <th>Access Granted</th>
                <th>Last Active</th>
                <th>Status</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {loading && pagedMembers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="tm-empty-row">
                    Loading team members...
                  </td>
                </tr>
              ) : pagedMembers.length > 0 ? (
                pagedMembers.map((member, idx) => {
                  const accessBadges = getAccessBadges(member);
                  const serialNo = (safePage - 1) * PAGE_SIZE + idx + 1;

                  return (
                    <tr key={member.id}>
                      <td>{serialNo}</td>
                      <td title={member.name}>{member.name}</td>
                      <td>{member.role}</td>
                      <td>{member.mobile}</td>
                      <td title={member.email}>{member.email}</td>
                      <td>
                        <div className="tm-access-list">
                          {accessBadges.map((badge) => (
                            <span
                              key={`${member.id}-${badge}`}
                              className="tm-badge tm-badge-cream"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>{member.lastActive}</td>
                      <td>
                        <span
                          className={
                            member.status === "Active"
                              ? "tm-badge tm-badge-green"
                              : "tm-badge tm-badge-red"
                          }
                        >
                          {member.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="tm-btn-view"
                          onClick={() => navigate(`/teams/${member.id}`)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="tm-empty-row">
                    No team members match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredMembers.length > 0 ? (
        <div className="tm-pagination">
          <span className="tm-page-summary">
            Showing {startIndex}–{endIndex} of{" "}
            {filteredMembers.length.toLocaleString("en-IN")}
          </span>
          <div className="tm-page-controls">
            <button
              type="button"
              className="tm-page-btn"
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
                <span key={`tm-gap-${idx}`} className="tm-page-ellipsis">
                  ...
                </span>
              ) : (
                <button
                  key={`tm-page-${item}`}
                  type="button"
                  className={`tm-page-btn${safePage === item ? " active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              className="tm-page-btn"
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

      {toast ? <div className="tm-toast">{toast}</div> : null}
    </div>
  );
}