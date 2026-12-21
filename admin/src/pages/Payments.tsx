import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMembers } from "../context/MembersContext";
import type { MemberRecord, PlanType } from "../types/member";
import "../styles/payments.css";

type PaidPlan = Exclude<PlanType, "Free">;
type PaymentStatus = "Success" | "Failed";
type DateRangeKey =
  | ""
  | "Current Month"
  | "Last Month"
  | "Last 3 Months"
  | "Last 6 Months"
  | "Current Financial Year"
  | "Last Financial Year";
type DropdownKey = "plan" | "status" | "date";

interface PaymentFilters {
  plan: string;
  status: string;
  dateRange: DateRangeKey;
}

interface PaymentRow {
  id: string;
  invoiceNo: string;
  memberId?: string;
  name: string;
  mobile: string;
  email: string;
  city: string;
  amountValue: number;
  amountLabel: string;
  dateLabel: string;
  timestamp: number;
  method: string;
  upiReference: string;
  plan: PaidPlan;
  status: PaymentStatus;
  failureReason?: string;
}

const EMPTY_FILTERS: PaymentFilters = {
  plan: "",
  status: "",
  dateRange: "",
};

const PLAN_OPTIONS: readonly PaidPlan[] = ["Gold", "Silver"];
const STATUS_OPTIONS: readonly PaymentStatus[] = ["Success", "Failed"];
const DATE_OPTIONS: ReadonlyArray<Exclude<DateRangeKey, "">> = [
  "Current Month",
  "Last Month",
  "Last 3 Months",
  "Last 6 Months",
  "Current Financial Year",
  "Last Financial Year",
];

const PAGE_SIZE = 8;

function parseAmountValue(amountStr: string): number {
  const digits = amountStr.replace(/[^\d]/g, "");
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function extractInclusiveGst(total: number) {
  const gst = Math.round((total * 18) / 118);
  const taxable = total - gst;
  const cgst = Math.round(gst / 2);
  const sgst = gst - cgst;
  return { taxable, cgst, sgst, gst };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseTimestamp(dateStr: string): number {
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function formatDateTimeLabel(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();

  if (isToday) {
    return `Today, ${time}`;
  }

  const dayPart = date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${dayPart}, ${time}`;
}

function matchesDateRange(timestamp: number, range: DateRangeKey): boolean {
  if (!range) return true;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const endOfToday = new Date(year, month, now.getDate(), 23, 59, 59, 999).getTime();

  // Indian financial year runs April 1 to March 31
  const currentFyStartYear = month >= 3 ? year : year - 1;

  if (range === "Current Month") {
    const start = new Date(year, month, 1, 0, 0, 0, 0).getTime();
    const end = new Date(year, month + 1, 0, 23, 59, 59, 999).getTime();
    return timestamp >= start && timestamp <= end;
  }

  if (range === "Last Month") {
    const start = new Date(year, month - 1, 1, 0, 0, 0, 0).getTime();
    const end = new Date(year, month, 0, 23, 59, 59, 999).getTime();
    return timestamp >= start && timestamp <= end;
  }

  if (range === "Last 3 Months") {
    const start = new Date(year, month - 3, now.getDate(), 0, 0, 0, 0).getTime();
    return timestamp >= start && timestamp <= endOfToday;
  }

  if (range === "Last 6 Months") {
    const start = new Date(year, month - 6, now.getDate(), 0, 0, 0, 0).getTime();
    return timestamp >= start && timestamp <= endOfToday;
  }

  if (range === "Current Financial Year") {
    const start = new Date(currentFyStartYear, 3, 1, 0, 0, 0, 0).getTime();
    const end = new Date(currentFyStartYear + 1, 2, 31, 23, 59, 59, 999).getTime();
    return timestamp >= start && timestamp <= end;
  }

  if (range === "Last Financial Year") {
    const start = new Date(currentFyStartYear - 1, 3, 1, 0, 0, 0, 0).getTime();
    const end = new Date(currentFyStartYear, 2, 31, 23, 59, 59, 999).getTime();
    return timestamp >= start && timestamp <= end;
  }

  return true;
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

function buildPaymentRows(members: MemberRecord[]): PaymentRow[] {
  const rows: PaymentRow[] = [];
  let invCounter = 12;

  const findByIndex = (idx: number) => members[idx % Math.max(members.length, 1)];
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  // Sample recent attempts spanning Current Month, Last Month, and Last FY
  const extraSamples: Array<{
    memberIdx: number;
    plan: PaidPlan;
    status: PaymentStatus;
    timestamp: number;
    upiReference: string;
    failureReason?: string;
  }> = [
    {
      memberIdx: 0,
      plan: "Gold",
      status: "Success",
      timestamp: new Date(y, m, d, 14, 30).getTime(),
      upiReference: "658975412312",
    },
    {
      memberIdx: 2,
      plan: "Gold",
      status: "Failed",
      timestamp: new Date(y, m, d, 11, 45).getTime(),
      upiReference: "--",
      failureReason: "UPI collect request timed out before approval.",
    },
    {
      memberIdx: 1,
      plan: "Silver",
      status: "Failed",
      timestamp: new Date(y, m, Math.max(1, d - 4), 12, 15).getTime(),
      upiReference: "--",
      failureReason: "Insufficient balance reported by issuing bank.",
    },
    {
      memberIdx: 3,
      plan: "Gold",
      status: "Success",
      timestamp: new Date(y, m - 1, 18, 16, 20).getTime(),
      upiReference: "658912349876",
    },
    {
      memberIdx: 4,
      plan: "Silver",
      status: "Failed",
      timestamp: new Date(y, m - 1, 9, 10, 5).getTime(),
      upiReference: "--",
      failureReason: "Transaction cancelled by member in UPI app.",
    },
    {
      memberIdx: 5,
      plan: "Silver",
      status: "Success",
      timestamp: new Date(y, m - 5, 14, 15, 40).getTime(),
      upiReference: "599874512036",
    },
    {
      memberIdx: 6,
      plan: "Gold",
      status: "Success",
      timestamp: new Date(m >= 3 ? y : y - 1, 1, 11, 13, 10).getTime(),
      upiReference: "548796321458",
    },
    {
      memberIdx: 7,
      plan: "Silver",
      status: "Failed",
      timestamp: new Date(m >= 3 ? y - 1 : y - 2, 10, 22, 18, 30).getTime(),
      upiReference: "--",
      failureReason: "Bank server temporarily unavailable.",
    },
  ];

  if (members.length > 0) {
    extraSamples.forEach((sample, idx) => {
      const member = findByIndex(sample.memberIdx);
      const amountValue = sample.plan === "Gold" ? 1490 : 990;
      const invoiceNo =
        sample.status === "Success"
          ? `INV-${String(invCounter).padStart(5, "0")}`
          : "--";
      if (sample.status === "Success") invCounter += 1;

      rows.push({
        id: `sample-pay-${idx}`,
        invoiceNo,
        memberId: member.id,
        name: member.name,
        mobile: member.personal.mobile,
        email: member.personal.email,
        city: member.city,
        amountValue,
        amountLabel: formatInr(amountValue),
        dateLabel: formatDateTimeLabel(sample.timestamp),
        timestamp: sample.timestamp,
        method: "UPI",
        upiReference: sample.upiReference,
        plan: sample.plan,
        status: sample.status,
        failureReason: sample.failureReason,
      });
    });
  }

  // Pull real subscription payments from MembersContext
  members.forEach((member) => {
    member.subscriptions.forEach((sub) => {
      const amountValue =
        parseAmountValue(sub.amount) || (sub.plan === "Gold" ? 1490 : 990);
      const baseTs = parseTimestamp(sub.started);
      const withTimeTs = baseTs + 12 * 60 * 60 * 1000 + 15 * 60 * 1000;
      const invoiceNo = `INV-${String(invCounter).padStart(5, "0")}`;
      invCounter += 1;

      rows.push({
        id: `ctx-pay-${member.id}-${sub.id}`,
        invoiceNo,
        memberId: member.id,
        name: member.name,
        mobile: member.personal.mobile,
        email: member.personal.email,
        city: member.city,
        amountValue,
        amountLabel: formatInr(amountValue),
        dateLabel: formatDateTimeLabel(withTimeTs),
        timestamp: withTimeTs,
        method: sub.method,
        upiReference: sub.upiReference,
        plan: sub.plan,
        status: "Success",
      });
    });
  });

  return rows.sort((a, b) => b.timestamp - a.timestamp);
}

function buildInvoiceHtml(row: PaymentRow): string {
  const { taxable, cgst, sgst } = extractInclusiveGst(row.amountValue);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(row.invoiceNo)} - Maratha Saathi</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1f1916; margin: 36px auto; max-width: 680px; padding: 28px; border: 1px solid #e6ddd6; border-radius: 12px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #ff6b1a; padding-bottom: 14px; margin-bottom: 20px; }
    .brand { font-size: 22px; font-weight: 700; margin: 0 0 4px; }
    .muted { color: #6e645e; font-size: 12px; margin: 2px 0; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; margin-bottom: 22px; font-size: 13px; }
    .label { color: #7d736c; font-size: 11px; margin-bottom: 2px; }
    .val { font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #ece3dc; }
    th { background: #faf7f4; }
    .right { text-align: right; }
    .total td { font-weight: 700; font-size: 15px; border-top: 2px solid #1f1916; border-bottom: none; }
    .foot { margin-top: 28px; font-size: 11px; color: #7d736c; text-align: center; }
  </style>
</head>
<body>
  <div class="top">
    <div>
      <p class="brand">Maratha Saathi</p>
      <p class="muted">Tax Invoice (Sample Admin Copy)</p>
    </div>
    <div style="text-align:right">
      <div class="val">${escapeHtml(row.invoiceNo)}</div>
      <p class="muted">${escapeHtml(row.dateLabel)}</p>
    </div>
  </div>
  <div class="grid">
    <div><div class="label">Billed To</div><div class="val">${escapeHtml(row.name)}</div></div>
    <div><div class="label">Mobile</div><div class="val">${escapeHtml(row.mobile)}</div></div>
    <div><div class="label">Email</div><div class="val">${escapeHtml(row.email)}</div></div>
    <div><div class="label">City</div><div class="val">${escapeHtml(row.city)}</div></div>
    <div><div class="label">Payment Method</div><div class="val">${escapeHtml(row.method)}</div></div>
    <div><div class="label">UPI Reference</div><div class="val">${escapeHtml(row.upiReference)}</div></div>
  </div>
  <table>
    <thead>
      <tr><th>Description</th><th class="right">Amount</th></tr>
    </thead>
    <tbody>
      <tr><td>${escapeHtml(row.plan)} Membership Plan (Taxable Value)</td><td class="right">${escapeHtml(formatInr(taxable))}</td></tr>
      <tr><td>CGST (9%)</td><td class="right">${escapeHtml(formatInr(cgst))}</td></tr>
      <tr><td>SGST (9%)</td><td class="right">${escapeHtml(formatInr(sgst))}</td></tr>
      <tr class="total"><td>Total Paid (GST Inclusive)</td><td class="right">${escapeHtml(row.amountLabel)}</td></tr>
    </tbody>
  </table>
  <p class="foot">This is a computer-generated sample invoice from the Maratha Saathi Admin Console.</p>
</body>
</html>`;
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
  minWidth = 112,
  onToggle,
  onSelect,
}: InlineDropdownProps) {
  return (
    <div className="pay-dropdown">
      <button
        type="button"
        className={`pay-dropdown-trigger${isOpen ? " open" : ""}${value ? " selected" : ""}`}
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
        <div className="pay-dropdown-menu" role="listbox" aria-label={label}>
          {options.map((option) => {
            const isSelected = value === option;
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`pay-dropdown-option${isSelected ? " active" : ""}`}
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

export function Payments() {
  const navigate = useNavigate();
  const { members } = useMembers();
  const filterRowRef = useRef<HTMLDivElement | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [draftFilters, setDraftFilters] =
    useState<PaymentFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<PaymentFilters>(EMPTY_FILTERS);
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null);
  const [page, setPage] = useState(1);

  const [selectedRow, setSelectedRow] = useState<PaymentRow | null>(null);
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
        setSelectedRow(null);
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

  const memberIds = useMemo(
    () => new Set(members.map((member) => member.id)),
    [members]
  );

  const allRows = useMemo(() => buildPaymentRows(members), [members]);

  const filteredRows = useMemo(() => {
    const query = appliedQuery.trim().toLowerCase();

    return allRows.filter((row) => {
      if (query) {
        const matches =
          row.invoiceNo.toLowerCase().includes(query) ||
          row.name.toLowerCase().includes(query) ||
          row.mobile.toLowerCase().includes(query) ||
          row.upiReference.toLowerCase().includes(query) ||
          (row.memberId ?? "").toLowerCase().includes(query) ||
          row.plan.toLowerCase().includes(query) ||
          row.status.toLowerCase().includes(query);
        if (!matches) return false;
      }

      if (appliedFilters.plan && row.plan !== appliedFilters.plan) {
        return false;
      }
      if (appliedFilters.status && row.status !== appliedFilters.status) {
        return false;
      }
      if (
        appliedFilters.dateRange &&
        !matchesDateRange(row.timestamp, appliedFilters.dateRange)
      ) {
        return false;
      }

      return true;
    });
  }, [allRows, appliedQuery, appliedFilters]);

  const kpis = useMemo(() => {
    let collected = 0;
    let successCount = 0;
    let failedCount = 0;

    filteredRows.forEach((row) => {
      if (row.status === "Success") {
        collected += row.amountValue;
        successCount += 1;
      } else {
        failedCount += 1;
      }
    });

    const { gst } = extractInclusiveGst(collected);
    return { collected, successCount, failedCount, gst };
  }, [filteredRows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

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

  const handleDownloadInvoice = (row: PaymentRow) => {
    if (row.status !== "Success") return;
    const html = buildInvoiceHtml(row);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${row.invoiceNo}-${row.name.replace(/\s+/g, "-").toLowerCase()}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setToast(`Invoice ${row.invoiceNo} downloaded`);
  };

  const startIndex =
    filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredRows.length);

  const selectedGst = selectedRow
    ? extractInclusiveGst(selectedRow.amountValue)
    : null;

  return (
    <div className="pay-wrap">
      <div className="pay-filter-card">
        <form className="pay-search-form" onSubmit={handleApply}>
          <input
            type="text"
            className="pay-search-input"
            placeholder="Search Invoice, ID, Payment, Tickets"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search payments"
          />
          <button type="submit" className="pay-search-btn" aria-label="Search">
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

        <div className="pay-filter-row" ref={filterRowRef}>
          <span className="pay-filter-label">Filter</span>

          <InlineDropdown
            label="Plan"
            value={draftFilters.plan}
            options={PLAN_OPTIONS}
            isOpen={openDropdown === "plan"}
            minWidth={102}
            onToggle={() =>
              setOpenDropdown((prev) => (prev === "plan" ? null : "plan"))
            }
            onSelect={(val) => {
              setDraftFilters((prev) => ({ ...prev, plan: val }));
              setOpenDropdown(null);
            }}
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
            onSelect={(val) => {
              setDraftFilters((prev) => ({ ...prev, status: val }));
              setOpenDropdown(null);
            }}
          />

          <InlineDropdown
            label="Date"
            value={draftFilters.dateRange}
            options={DATE_OPTIONS}
            isOpen={openDropdown === "date"}
            minWidth={172}
            onToggle={() =>
              setOpenDropdown((prev) => (prev === "date" ? null : "date"))
            }
            onSelect={(val) => {
              setDraftFilters((prev) => ({
                ...prev,
                dateRange: val as DateRangeKey,
              }));
              setOpenDropdown(null);
            }}
          />

          <button
            type="button"
            className="pay-btn-pill-orange"
            onClick={() => handleApply()}
          >
            Apply Filter
          </button>

          <button
            type="button"
            className="pay-btn-pill-peach"
            onClick={handleReset}
          >
            Reset Filter
          </button>
        </div>
      </div>

      {/* Live totals from filtered mock rows; swap with backend aggregates once wired */}
      <div className="pay-kpi-grid">
        <div className="pay-kpi-card">
          <span className="pay-kpi-label">Collected</span>
          <span className="pay-kpi-value">{formatInr(kpis.collected)}</span>
        </div>
        <div className="pay-kpi-card">
          <span className="pay-kpi-label">Successful Payment</span>
          <span className="pay-kpi-value">
            {kpis.successCount.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="pay-kpi-card">
          <span className="pay-kpi-label">Failed</span>
          <span className="pay-kpi-value">
            {kpis.failedCount.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="pay-kpi-card">
          <span className="pay-kpi-label">GST Collected (18%)</span>
          <span className="pay-kpi-value">{formatInr(kpis.gst)}</span>
        </div>
      </div>

      <div className="pay-table-card">
        <div className="pay-table-scroll">
          <table className="pay-table">
            <thead>
              <tr>
                <th>Invoice No.</th>
                <th>Name</th>
                <th>Mobile</th>
                <th>Amount</th>
                <th>Date &amp; Time</th>
                <th>Method</th>
                <th>UPI Reference</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Invoice</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length > 0 ? (
                pagedRows.map((row) => {
                  const canOpenMember = Boolean(
                    row.memberId && memberIds.has(row.memberId)
                  );
                  const isSuccess = row.status === "Success";

                  return (
                    <tr key={row.id}>
                      <td>{row.invoiceNo}</td>
                      <td>
                        <button
                          type="button"
                          className="pay-member-link"
                          disabled={!canOpenMember}
                          onClick={() => {
                            if (row.memberId) {
                              navigate(`/members/${row.memberId}`);
                            }
                          }}
                        >
                          {row.name}
                        </button>
                      </td>
                      <td>{row.mobile}</td>
                      <td>{row.amountLabel}</td>
                      <td>{row.dateLabel}</td>
                      <td>{row.method}</td>
                      <td>{row.upiReference}</td>
                      <td>
                        <span
                          className={
                            row.plan === "Gold"
                              ? "pay-badge pay-badge-gold"
                              : "pay-badge pay-badge-silver"
                          }
                        >
                          {row.plan}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            isSuccess
                              ? "pay-badge pay-badge-green"
                              : "pay-badge pay-badge-red"
                          }
                        >
                          {row.status}
                        </span>
                      </td>
                      <td>
                        <div className="pay-invoice-actions">
                          <button
                            type="button"
                            className="pay-icon-btn"
                            disabled={!isSuccess}
                            title={
                              isSuccess
                                ? "Download invoice"
                                : "No invoice for failed payment"
                            }
                            aria-label={
                              isSuccess
                                ? `Download invoice ${row.invoiceNo}`
                                : "Invoice unavailable"
                            }
                            onClick={() => handleDownloadInvoice(row)}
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
                            className="pay-icon-btn"
                            title={
                              isSuccess
                                ? "View invoice"
                                : "View payment failure details"
                            }
                            aria-label={
                              isSuccess
                                ? `View invoice ${row.invoiceNo}`
                                : `View failure details for ${row.name}`
                            }
                            onClick={() => setSelectedRow(row)}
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
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="pay-empty-row">
                    No payments match your search or selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredRows.length > 0 ? (
        <div className="pay-pagination">
          <span className="pay-page-summary">
            Showing {startIndex}–{endIndex} of{" "}
            {filteredRows.length.toLocaleString("en-IN")}
          </span>
          <div className="pay-page-controls">
            <button
              type="button"
              className="pay-page-btn"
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
                <span key={`pay-gap-${idx}`} className="pay-page-ellipsis">
                  ...
                </span>
              ) : (
                <button
                  key={`pay-page-${item}`}
                  type="button"
                  className={`pay-page-btn${safePage === item ? " active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              className="pay-page-btn"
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

      {selectedRow && selectedGst ? (
        <div
          className="pay-modal-backdrop"
          onClick={() => setSelectedRow(null)}
        >
          <div className="pay-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pay-modal-header">
              <h3 className="pay-modal-title">
                {selectedRow.status === "Success"
                  ? `Invoice ${selectedRow.invoiceNo}`
                  : "Payment Failure Details"}
              </h3>
              <button
                type="button"
                className="pay-modal-close"
                onClick={() => setSelectedRow(null)}
                aria-label="Close"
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

            <div className="pay-modal-body">
              <div className="pay-inv-brand-row">
                <div>
                  <p className="pay-inv-brand">Maratha Saathi</p>
                  <p className="pay-inv-sub">
                    {selectedRow.status === "Success"
                      ? "Tax Invoice (GST Inclusive)"
                      : "Unpaid Attempt Record"}
                  </p>
                </div>
                <span
                  className={
                    selectedRow.status === "Success"
                      ? "pay-badge pay-badge-green"
                      : "pay-badge pay-badge-red"
                  }
                >
                  {selectedRow.status}
                </span>
              </div>

              <div className="pay-inv-grid">
                <div className="pay-inv-field">
                  <span className="pay-inv-label">Member</span>
                  <span className="pay-inv-value">{selectedRow.name}</span>
                </div>
                <div className="pay-inv-field">
                  <span className="pay-inv-label">Mobile</span>
                  <span className="pay-inv-value">{selectedRow.mobile}</span>
                </div>
                <div className="pay-inv-field">
                  <span className="pay-inv-label">Date &amp; Time</span>
                  <span className="pay-inv-value">{selectedRow.dateLabel}</span>
                </div>
                <div className="pay-inv-field">
                  <span className="pay-inv-label">Plan</span>
                  <span className="pay-inv-value">{selectedRow.plan}</span>
                </div>
                <div className="pay-inv-field">
                  <span className="pay-inv-label">Method</span>
                  <span className="pay-inv-value">{selectedRow.method}</span>
                </div>
                <div className="pay-inv-field">
                  <span className="pay-inv-label">UPI Reference</span>
                  <span className="pay-inv-value">
                    {selectedRow.upiReference}
                  </span>
                </div>
              </div>

              {selectedRow.status === "Success" ? (
                <div className="pay-inv-breakdown">
                  <div className="pay-inv-line">
                    <span>Taxable Value</span>
                    <span>{formatInr(selectedGst.taxable)}</span>
                  </div>
                  <div className="pay-inv-line">
                    <span>CGST (9%)</span>
                    <span>{formatInr(selectedGst.cgst)}</span>
                  </div>
                  <div className="pay-inv-line">
                    <span>SGST (9%)</span>
                    <span>{formatInr(selectedGst.sgst)}</span>
                  </div>
                  <div className="pay-inv-line total">
                    <span>Total Paid</span>
                    <span>{selectedRow.amountLabel}</span>
                  </div>
                </div>
              ) : (
                <div className="pay-fail-note">
                  <strong>Reason:</strong>{" "}
                  {selectedRow.failureReason ??
                    "Payment could not be completed. No invoice was generated."}
                </div>
              )}
            </div>

            <div className="pay-modal-footer">
              <button
                type="button"
                className="pay-btn-muted"
                onClick={() => setSelectedRow(null)}
              >
                Close
              </button>
              {selectedRow.status === "Success" ? (
                <button
                  type="button"
                  className="pay-btn-primary"
                  onClick={() => handleDownloadInvoice(selectedRow)}
                >
                  Download Invoice
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {toast ? <div className="pay-toast">{toast}</div> : null}
    </div>
  );
}