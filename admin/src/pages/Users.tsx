import { type FormEvent, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { DataTable, type TableColumn } from "../components/DataTable";
import { FilterDropdown } from "../components/FilterDropdown";
import { useMembers } from "../context/MembersContext";
import {
  GENDER_OPTIONS,
  MANAGED_BY_OPTIONS,
  PLAN_OPTIONS,
  STATUS_FILTER_OPTIONS,
  SUB_CASTE_OPTIONS,
} from "../data/membersMock";
import type { MemberFilters, MemberRecord } from "../types/member";
import "../styles/members.css";

const EMPTY_FILTERS: MemberFilters = {
  gender: "",
  managedBy: "",
  subCaste: "",
  plan: "",
  status: "",
};

const PAGE_SIZE = 8;

function planBadgeClass(plan: MemberRecord["plan"]): string {
  if (plan === "Gold") return "ms-badge ms-badge-gold";
  if (plan === "Silver") return "ms-badge ms-badge-silver";
  return "ms-badge ms-badge-free";
}

function renderStatusBadge(member: MemberRecord) {
  if (member.accountStatus === "Suspended") {
    return <span className="ms-badge ms-badge-red">Suspended</span>;
  }
  if (member.verificationStatus === "Verified") {
    return <span className="ms-badge ms-badge-green">Verified</span>;
  }
  if (member.verificationStatus === "Pending") {
    return <span className="ms-badge ms-badge-amber">Pending</span>;
  }
  return <span className="ms-badge ms-badge-red">Not Submitted</span>;
}

export function Users() {
  const navigate = useNavigate();
  const { members, loading, error } = useMembers();

  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [draftFilters, setDraftFilters] = useState<MemberFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<MemberFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const filteredMembers = useMemo(() => {
    const query = appliedQuery.trim().toLowerCase();

    return members.filter((member) => {
      if (query) {
        const matchesText =
          member.id.toLowerCase().includes(query) ||
          member.name.toLowerCase().includes(query) ||
          member.subCaste.toLowerCase().includes(query) ||
          member.city.toLowerCase().includes(query) ||
          member.personal.email.toLowerCase().includes(query) ||
          member.personal.mobile.toLowerCase().includes(query);
        if (!matchesText) return false;
      }

      if (appliedFilters.gender && member.gender !== appliedFilters.gender) {
        return false;
      }
      if (
        appliedFilters.managedBy &&
        member.managedBy !== appliedFilters.managedBy
      ) {
        return false;
      }
      if (
        appliedFilters.subCaste &&
        member.subCaste !== appliedFilters.subCaste
      ) {
        return false;
      }
      if (appliedFilters.plan && member.plan !== appliedFilters.plan) {
        return false;
      }
      if (appliedFilters.status) {
        if (
          appliedFilters.status === "ID verified" &&
          (member.verificationStatus !== "Verified" ||
            member.accountStatus === "Suspended")
        ) {
          return false;
        }
        if (
          appliedFilters.status === "ID pending" &&
          (member.verificationStatus !== "Pending" ||
            member.accountStatus === "Suspended")
        ) {
          return false;
        }
        if (
          appliedFilters.status === "Incomplete profile" &&
          member.verificationStatus !== "Not Submitted" &&
          (member.profileCompletion ?? 0) >= 85
        ) {
          return false;
        }
        if (
          appliedFilters.status === "Suspended" &&
          member.accountStatus !== "Suspended"
        ) {
          return false;
        }
      }

      return true;
    });
  }, [members, appliedQuery, appliedFilters]);

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredMembers.slice(start, start + PAGE_SIZE);
  }, [filteredMembers, page]);

  const handleApply = (event?: FormEvent<HTMLFormElement>) => {
    if (event) event.preventDefault();
    setAppliedQuery(searchInput);
    setAppliedFilters(draftFilters);
    setPage(1);
  };

  const handleReset = () => {
    setSearchInput("");
    setAppliedQuery("");
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const columns: ReadonlyArray<TableColumn<MemberRecord>> = [
    { key: "id", header: "User ID", render: (m) => m.id },
    { key: "name", header: "Name", render: (m) => m.name },
    { key: "age", header: "Age", render: (m) => m.age || "--" },
    { key: "gender", header: "Gender", render: (m) => m.gender },
    { key: "managedBy", header: "Managed By", render: (m) => m.managedBy },
    { key: "subCaste", header: "Sub Caste", render: (m) => m.subCaste || "--" },
    {
      key: "plan",
      header: "Plan",
      render: (m) => <span className={planBadgeClass(m.plan)}>{m.plan}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (m) => renderStatusBadge(m),
    },
    {
      key: "profile",
      header: "Profile",
      render: (m) =>
        typeof m.profileCompletion === "number"
          ? `${m.profileCompletion}%`
          : "--",
    },
    { key: "joined", header: "Joined", render: (m) => m.joined },
    {
      key: "view",
      header: "View",
      render: (m) => (
        <button
          type="button"
          className="ms-btn-view"
          onClick={() => navigate(`/members/${m.id}`)}
        >
          View
        </button>
      ),
    },
  ];

  const hasActiveCriteria =
    Boolean(appliedQuery.trim()) ||
    Object.values(appliedFilters).some((val) => Boolean(val));

  return (
    <div className="ms-members-page">
      <h2 className="ms-members-heading">
        {filteredMembers.length.toLocaleString("en-IN")}{" "}
        {hasActiveCriteria ? "matching profiles" : "registered profiles"}
      </h2>
      {error ? <p className="ms-table-empty">{error}</p> : null}

      <div className="ms-filter-card">
        <form className="ms-search-form" onSubmit={handleApply}>
          <input
            type="text"
            className="ms-search-input"
            placeholder="Search members, ID, Payment, Tickets"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search members"
          />
          <button
            type="submit"
            className="ms-search-btn"
            aria-label="Search"
          >
            <Search size={17} />
          </button>
        </form>

        <div className="ms-filter-row">
          <span className="ms-filter-label">Filter</span>

          <FilterDropdown
            label="Gender"
            options={GENDER_OPTIONS}
            value={draftFilters.gender}
            onChange={(val) =>
              setDraftFilters((prev) => ({ ...prev, gender: val }))
            }
            minWidth={108}
          />

          <FilterDropdown
            label="Managed by"
            options={MANAGED_BY_OPTIONS}
            value={draftFilters.managedBy}
            onChange={(val) =>
              setDraftFilters((prev) => ({ ...prev, managedBy: val }))
            }
            minWidth={120}
          />

          <FilterDropdown
            label="Sub Caste"
            options={SUB_CASTE_OPTIONS}
            value={draftFilters.subCaste}
            onChange={(val) =>
              setDraftFilters((prev) => ({ ...prev, subCaste: val }))
            }
            minWidth={126}
          />

          <FilterDropdown
            label="Plan"
            options={PLAN_OPTIONS}
            value={draftFilters.plan}
            onChange={(val) =>
              setDraftFilters((prev) => ({ ...prev, plan: val }))
            }
            minWidth={96}
          />

          <FilterDropdown
            label="Status"
            options={STATUS_FILTER_OPTIONS}
            value={draftFilters.status}
            onChange={(val) =>
              setDraftFilters((prev) => ({ ...prev, status: val }))
            }
            minWidth={118}
          />

          <button
            type="button"
            className="ms-btn-pill-orange"
            onClick={() => handleApply()}
          >
            Apply Filter
          </button>

          <button
            type="button"
            className="ms-btn-pill-peach"
            onClick={handleReset}
          >
            Reset Filter
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={paginatedRows}
        rowKey={(row) => row.id}
        emptyMessage={
          loading ? "Loading members..." : "No records match the current filters."
        }
        page={page}
        pageSize={PAGE_SIZE}
        totalItems={filteredMembers.length}
        onPageChange={setPage}
      />
    </div>
  );
}