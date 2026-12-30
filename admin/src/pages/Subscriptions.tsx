import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient, getApiErrorMessage } from "../api/client";
import { useMembers } from "../context/MembersContext";
import type { GenderType, ManagedByType, PlanType } from "../types/member";
import "../styles/subscriptions.css";

type SubscriptionStatus = "Active" | "Expired";
type DropdownKey = "gender" | "managedBy" | "plan" | "status";

interface SubscriptionFilters {
  gender: string;
  managedBy: string;
  plan: string;
  status: string;
}

interface SubscriptionRow {
  rowKey: string;
  memberId: string;
  userId: string;
  name: string;
  age: number;
  gender: GenderType;
  managedBy: ManagedByType;
  amount: string;
  method: string;
  upiReference: string;
  started: string;
  ends: string;
  plan: PlanType;
  status: SubscriptionStatus;
}

const EMPTY_FILTERS: SubscriptionFilters = {
  gender: "",
  managedBy: "",
  plan: "",
  status: "",
};

const GENDER_OPTIONS: readonly GenderType[] = ["Male", "Female"];
const MANAGED_BY_OPTIONS: readonly ManagedByType[] = ["Self", "Family"];
const PLAN_OPTIONS: readonly PlanType[] = ["Gold", "Silver", "Free"];
const STATUS_OPTIONS: readonly SubscriptionStatus[] = ["Active", "Expired"];

const PAGE_SIZE = 8;

function getPlanBadgeClass(plan: PlanType): string {
  if (plan === "Gold") return "sub-badge sub-badge-gold";
  if (plan === "Silver") return "sub-badge sub-badge-silver";
  return "sub-badge sub-badge-free";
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
  minWidth = 116,
  onToggle,
  onSelect,
}: InlineDropdownProps) {
  return (
    <div className="sub-dropdown">
      <button
        type="button"
        className={`sub-dropdown-trigger${isOpen ? " open" : ""}${value ? " selected" : ""}`}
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
        <div className="sub-dropdown-menu" role="listbox" aria-label={label}>
          {options.map((option) => {
            const isSelected = value === option;
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`sub-dropdown-option${isSelected ? " active" : ""}`}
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

export function Subscriptions() {
  const navigate = useNavigate();
  const { members } = useMembers();
  const filterRowRef = useRef<HTMLDivElement | null>(null);

  const [rows, setRows] = useState<SubscriptionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [draftFilters, setDraftFilters] =
    useState<SubscriptionFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<SubscriptionFilters>(EMPTY_FILTERS);
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null);
  const [page, setPage] = useState(1);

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
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      apiClient.get<{ subscriptions?: Array<Record<string, unknown>> }>(
        "/admin/subscriptions"
      ),
      apiClient.get<{ payments?: Array<Record<string, unknown>> }>(
        "/admin/payments"
      ),
    ])
      .then(([subRes, payRes]) => {
        if (!active) return;

        const memberMap = new Map(members.map((m) => [m.id, m]));
        const paymentBySub = new Map<string, Record<string, unknown>>();
        for (const p of payRes.data.payments ?? []) {
          if (p.subscription_id) {
            paymentBySub.set(String(p.subscription_id), p);
          }
        }

        const mapped: SubscriptionRow[] = (
          subRes.data.subscriptions ?? []
        ).map((s, idx) => {
          const memberId = String(s.member_id ?? "");
          const member = memberMap.get(memberId);
          const subId = String(s.id ?? `sub-${idx}`);
          const pay = paymentBySub.get(subId);
          const amountPaise = Number(pay?.amount_paise ?? 0) || 0;
          const plan: PlanType =
            s.plan === "Gold" ? "Gold" : s.plan === "Silver" ? "Silver" : "Free";
          const status: SubscriptionStatus =
            s.status === "Expired" || s.status === "Cancelled"
              ? "Expired"
              : "Active";

          return {
            rowKey: `${memberId}-${subId}`,
            memberId,
            userId: memberId,
            name: String(s.member_name ?? member?.name ?? "Member"),
            age: member?.age ?? 0,
            gender: (member?.gender ?? "Male") as GenderType,
            managedBy: (member?.managedBy ?? "Self") as ManagedByType,
            amount:
              amountPaise > 0
                ? `₹${Math.round(amountPaise / 100).toLocaleString("en-IN")}`
                : "--",
            method: pay?.gateway_ref ? "Gateway" : "UPI",
            upiReference: String(pay?.gateway_ref ?? subId),
            started: String(s.started_at ?? "").slice(0, 10),
            ends: String(s.expires_at ?? "").slice(0, 10),
            plan,
            status,
          };
        });

        setRows(mapped);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, "Failed to load subscriptions."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [members]);

  const filteredRows = useMemo(() => {
    const query = appliedQuery.trim().toLowerCase();

    return rows.filter((row) => {
      if (query) {
        const matches =
          row.userId.toLowerCase().includes(query) ||
          row.name.toLowerCase().includes(query) ||
          row.upiReference.toLowerCase().includes(query) ||
          row.method.toLowerCase().includes(query) ||
          row.amount.toLowerCase().includes(query) ||
          row.plan.toLowerCase().includes(query) ||
          row.status.toLowerCase().includes(query);
        if (!matches) return false;
      }

      if (appliedFilters.gender && row.gender !== appliedFilters.gender) {
        return false;
      }
      if (
        appliedFilters.managedBy &&
        row.managedBy !== appliedFilters.managedBy
      ) {
        return false;
      }
      if (appliedFilters.plan && row.plan !== appliedFilters.plan) {
        return false;
      }
      if (appliedFilters.status && row.status !== appliedFilters.status) {
        return false;
      }

      return true;
    });
  }, [rows, appliedQuery, appliedFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  const hasActiveCriteria =
    Boolean(appliedQuery.trim()) ||
    Object.values(appliedFilters).some((val) => Boolean(val));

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

  const updateFilter = (key: DropdownKey, value: string) => {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
    setOpenDropdown(null);
  };

  const startIndex =
    filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredRows.length);

  return (
    <div className="sub-wrap">
      <h2 className="sub-heading">
        {filteredRows.length.toLocaleString("en-IN")}{" "}
        {hasActiveCriteria ? "matching subscriptions" : "Subscribed profiles"}
      </h2>
      {error ? <p className="sub-empty-row">{error}</p> : null}

      <div className="sub-filter-card">
        <form className="sub-search-form" onSubmit={handleApply}>
          <input
            type="text"
            className="sub-search-input"
            placeholder="Search members, ID, Payment, Tickets"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search subscriptions"
          />
          <button type="submit" className="sub-search-btn" aria-label="Search">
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

        <div className="sub-filter-row" ref={filterRowRef}>
          <span className="sub-filter-label">Filter</span>

          <InlineDropdown
            label="Gender"
            value={draftFilters.gender}
            options={GENDER_OPTIONS}
            isOpen={openDropdown === "gender"}
            minWidth={108}
            onToggle={() =>
              setOpenDropdown((prev) => (prev === "gender" ? null : "gender"))
            }
            onSelect={(val) => updateFilter("gender", val)}
          />

          <InlineDropdown
            label="Managed by"
            value={draftFilters.managedBy}
            options={MANAGED_BY_OPTIONS}
            isOpen={openDropdown === "managedBy"}
            minWidth={124}
            onToggle={() =>
              setOpenDropdown((prev) =>
                prev === "managedBy" ? null : "managedBy"
              )
            }
            onSelect={(val) => updateFilter("managedBy", val)}
          />

          <InlineDropdown
            label="Plan"
            value={draftFilters.plan}
            options={PLAN_OPTIONS}
            isOpen={openDropdown === "plan"}
            minWidth={100}
            onToggle={() =>
              setOpenDropdown((prev) => (prev === "plan" ? null : "plan"))
            }
            onSelect={(val) => updateFilter("plan", val)}
          />

          <InlineDropdown
            label="Status"
            value={draftFilters.status}
            options={STATUS_OPTIONS}
            isOpen={openDropdown === "status"}
            minWidth={112}
            onToggle={() =>
              setOpenDropdown((prev) => (prev === "status" ? null : "status"))
            }
            onSelect={(val) => updateFilter("status", val)}
          />

          <button
            type="button"
            className="sub-btn-pill-orange"
            onClick={() => handleApply()}
          >
            Apply Filter
          </button>

          <button
            type="button"
            className="sub-btn-pill-peach"
            onClick={handleReset}
          >
            Reset Filter
          </button>
        </div>
      </div>

      <div className="sub-table-card">
        <div className="sub-table-scroll">
          <table className="sub-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Name</th>
                <th>Age</th>
                <th>Gender</th>
                <th>Managed by</th>
                <th>Amount</th>
                <th>Method</th>
                <th>UPI Reference</th>
                <th>Started</th>
                <th>Ends</th>
                <th>Plan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="sub-empty-row">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : pagedRows.length > 0 ? (
                pagedRows.map((row) => (
                  <tr key={row.rowKey}>
                    <td>
                      <button
                        type="button"
                        className="sub-member-link"
                        onClick={() => navigate(`/members/${row.memberId}`)}
                      >
                        {row.userId}
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="sub-member-link"
                        onClick={() => navigate(`/members/${row.memberId}`)}
                      >
                        {row.name}
                      </button>
                    </td>
                    <td>{row.age || "--"}</td>
                    <td>{row.gender}</td>
                    <td>{row.managedBy}</td>
                    <td>{row.amount}</td>
                    <td>{row.method}</td>
                    <td>{row.upiReference}</td>
                    <td>{row.started}</td>
                    <td>{row.ends}</td>
                    <td>
                      <span className={getPlanBadgeClass(row.plan)}>
                        {row.plan}
                      </span>
                    </td>
                    <td>
                      <span
                        className={
                          row.status === "Active"
                            ? "sub-badge sub-badge-green"
                            : "sub-badge sub-badge-red"
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={12} className="sub-empty-row">
                    No subscriptions match your search or selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredRows.length > 0 ? (
        <div className="sub-pagination">
          <span className="sub-page-summary">
            Showing {startIndex}–{endIndex} of{" "}
            {filteredRows.length.toLocaleString("en-IN")}
          </span>
          <div className="sub-page-controls">
            <button
              type="button"
              className="sub-page-btn"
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
                <span key={`sub-gap-${idx}`} className="sub-page-ellipsis">
                  ...
                </span>
              ) : (
                <button
                  key={`sub-page-${item}`}
                  type="button"
                  className={`sub-page-btn${safePage === item ? " active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              className="sub-page-btn"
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