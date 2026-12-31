import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  computePlanPreview,
  type CouponDiscountType,
  type CouponEligibility,
  type CouponPlan,
  type CouponRecord,
  type CouponStatus,
  formatCompactInr,
  formatCouponDiscountSummary,
  formatCouponValidity,
  formatInr,
  PLAN_PRICES,
  useCoupons,
} from "../context/CouponsContext";
import { useMembers } from "../context/MembersContext";
import "../styles/coupons.css";

type StatusTabKey = "All" | CouponStatus;
type PlanFilterKey = "All" | CouponPlan;

const PLAN_OPTIONS: readonly CouponPlan[] = ["Silver", "Gold"];
const ELIGIBILITY_OPTIONS: readonly CouponEligibility[] = [
  "All members",
  "New members only",
  "Free plan only",
];
const PAGE_SIZE = 10;

function getStatusBadgeClass(status: CouponStatus): string {
  if (status === "Active") return "cpn-badge cpn-badge-green";
  if (status === "Scheduled") return "cpn-badge cpn-badge-amber";
  if (status === "Expired") return "cpn-badge cpn-badge-red";
  return "cpn-badge cpn-badge-gray";
}

function getPlanBadgeClass(plan: CouponPlan): string {
  return plan === "Gold"
    ? "cpn-badge cpn-badge-gold"
    : "cpn-badge cpn-badge-silver";
}

function isExpiringWithin7Days(endDate: string): boolean {
  if (!endDate) return false;
  const end = new Date(`${endDate}T23:59:59`);
  if (Number.isNaN(end.getTime())) return false;
  const diffMs = end.getTime() - Date.now();
  return diffMs >= 0 && diffMs <= 7 * 24 * 60 * 60 * 1000;
}

function formatUsage(used: number, limit: number | null): string {
  return `${used.toLocaleString("en-IN")} / ${
    limit === null ? "unlimited" : limit.toLocaleString("en-IN")
  }`;
}

function buildPagination(
  current: number,
  total: number
): Array<number | "..."> {
  if (total <= 6) return Array.from({ length: total }, (_, idx) => idx + 1);
  if (current <= 3) return [1, 2, 3, 4, "...", total];
  if (current >= total - 2) return [1, "...", total - 3, total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
}

interface DeleteModalProps {
  code: string;
  onCancel: () => void;
  onConfirm: () => void;
}

function DeleteModal({ code, onCancel, onConfirm }: DeleteModalProps) {
  return (
    <div className="cpn-modal-backdrop" onClick={onCancel}>
      <div className="cpn-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="cpn-modal-title">Delete coupon {code}?</h3>
        <p className="cpn-modal-text">
          Past redemptions remain on invoices. Members will no longer be able to
          apply <strong>{code}</strong> during checkout.
        </p>
        <div className="cpn-modal-actions">
          <button
            type="button"
            className="cpn-btn-outline"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cpn-btn-danger-solid"
            onClick={onConfirm}
          >
            Delete coupon
          </button>
        </div>
      </div>
    </div>
  );
}

interface CouponEditorProps {
  existing?: CouponRecord;
  initialReadOnly: boolean;
  onToast: (message: string) => void;
}

function CouponEditor({
  existing,
  initialReadOnly,
  onToast,
}: CouponEditorProps) {
  const navigate = useNavigate();
  const { addActivity } = useMembers();
  const {
    coupons,
    createCoupon,
    updateCoupon,
    toggleCouponStatus,
    deleteCoupon,
  } = useCoupons();
  const safeCoupons = Array.isArray(coupons) ? coupons : [];

  const [readOnly, setReadOnly] = useState(
    existing ? initialReadOnly : false
  );
  const [code, setCode] = useState(existing?.code ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [messageToMember, setMessageToMember] = useState(
    existing?.messageToMember ?? ""
  );
  const [discountType, setDiscountType] = useState<CouponDiscountType>(
    existing?.discountType ?? "Percentage"
  );
  const [discountValue, setDiscountValue] = useState(
    existing ? String(existing.discountValue) : "20"
  );
  const [maxDiscount, setMaxDiscount] = useState(
    existing?.maxDiscount !== null && existing?.maxDiscount !== undefined
      ? String(existing.maxDiscount)
      : ""
  );
  const [minPlanPrice, setMinPlanPrice] = useState(
    existing ? String(existing.minPlanPrice) : "990"
  );
  const [appliesTo, setAppliesTo] = useState<CouponPlan[]>(
    Array.isArray(existing?.appliesTo)
      ? [...existing.appliesTo]
      : ["Silver", "Gold"]
  );
  const [totalUsesLimit, setTotalUsesLimit] = useState(
    existing?.totalUsesLimit !== null && existing?.totalUsesLimit !== undefined
      ? String(existing.totalUsesLimit)
      : ""
  );
  const [usesPerMember, setUsesPerMember] = useState(
    existing ? String(existing.usesPerMember) : "1"
  );
  const [startDate, setStartDate] = useState(existing?.startDate ?? "");
  const [endDate, setEndDate] = useState(existing?.endDate ?? "");
  const [eligibility, setEligibility] = useState<CouponEligibility>(
    existing?.eligibility ?? "All members"
  );
  const [combinable, setCombinable] = useState(existing?.combinable ?? false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const numericDiscount = Number(discountValue) || 0;
  const numericMax = maxDiscount.trim() ? Number(maxDiscount) : null;
  const numericMinPrice = Number(minPlanPrice) || 0;

  const previewsByPlan = useMemo(() => {
    return appliesTo.map((plan) => {
      const price = PLAN_PRICES[plan];
      const calc = computePlanPreview({
        planPrice: price,
        discountType,
        discountValue: numericDiscount,
        maxDiscount: numericMax,
        minPlanPrice: numericMinPrice,
      });
      return { plan, price, ...calc };
    });
  }, [appliesTo, discountType, numericDiscount, numericMax, numericMinPrice]);

  const featuredPreview =
    previewsByPlan.find((item) => item.plan === "Gold") ?? previewsByPlan[0];

  const togglePlan = (plan: CouponPlan) => {
    if (readOnly) return;
    setAppliesTo((prev) =>
      prev.includes(plan)
        ? prev.filter((item) => item !== plan)
        : [...prev, plan]
    );
    setError(null);
  };

  const deriveStatus = (asDraft: boolean): CouponStatus => {
    if (asDraft) return "Draft";
    if (existing?.status === "Expired") return "Expired";
    const todayIso = new Date().toISOString().slice(0, 10);
    if (startDate && startDate > todayIso) return "Scheduled";
    if (endDate && endDate < todayIso) return "Expired";
    return "Active";
  };

  const handleSave = async (asDraft: boolean) => {
    const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!/^[A-Z0-9]{3,20}$/.test(cleanCode)) {
      return setError("Coupon code must be 3–20 letters or numbers only.");
    }
    const duplicate = safeCoupons.some(
      (item) => item.code === cleanCode && item.id !== existing?.id
    );
    if (duplicate) return setError(`Coupon code ${cleanCode} already exists.`);
    if (!description.trim())
      return setError("Please add an internal description.");

    const parsedDiscount = Number(discountValue);
    if (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0) {
      return setError("Enter a discount value greater than 0.");
    }
    if (discountType === "Percentage" && parsedDiscount > 100) {
      return setError("Percentage discount cannot exceed 100%.");
    }
    if (appliesTo.length === 0) {
      return setError("Select at least one plan (Silver or Gold).");
    }
    if (startDate && endDate && endDate < startDate) {
      return setError("End date cannot be earlier than start date.");
    }

    const parsedMax = maxDiscount.trim() ? Number(maxDiscount) : null;
    if (parsedMax !== null && (!Number.isFinite(parsedMax) || parsedMax < 0)) {
      return setError("Maximum discount must be a valid non-negative number.");
    }
    const parsedTotalUses = totalUsesLimit.trim()
      ? Number.parseInt(totalUsesLimit, 10)
      : null;
    if (
      parsedTotalUses !== null &&
      (!Number.isFinite(parsedTotalUses) || parsedTotalUses < 1)
    ) {
      return setError(
        "Total uses must be at least 1 (or leave blank for unlimited)."
      );
    }
    const parsedPerMember = Math.max(
      1,
      Number.parseInt(usesPerMember || "1", 10) || 1
    );

    const payload = {
      code: cleanCode,
      description: description.trim(),
      messageToMember:
        messageToMember.trim() ||
        `${description.trim()} applied to your plan.`,
      discountType,
      discountValue: parsedDiscount,
      maxDiscount: discountType === "Percentage" ? parsedMax : null,
      minPlanPrice: Math.max(0, Number(minPlanPrice) || 0),
      appliesTo,
      totalUsesLimit: parsedTotalUses,
      usesPerMember: parsedPerMember,
      startDate,
      endDate,
      eligibility,
      combinable,
      status: asDraft
        ? "Draft"
        : existing
          ? existing.status === "Draft"
            ? deriveStatus(false)
            : existing.status
          : deriveStatus(false),
    };

    setSaving(true);
    setError(null);
    try {
      if (existing) {
        await updateCoupon(existing.id, payload);
        addActivity({
          actorName: payload.code,
          actorId: existing.id,
          actionText: `Coupon updated (${payload.status})`,
          tone: payload.status === "Active" ? "green" : "yellow",
        });
        onToast(asDraft ? "Coupon saved as draft" : "Coupon changes saved");
      } else {
        const created = await createCoupon(payload);
        if (!created) {
          setError("Could not save coupon. Please try again.");
          return;
        }
        addActivity({
          actorName: created.code,
          actorId: created.id,
          actionText: `Coupon created (${created.status})`,
          tone: created.status === "Active" ? "green" : "orange",
        });
        onToast(
          created.status === "Draft"
            ? `Draft coupon ${created.code} created`
            : `Coupon ${created.code} saved as ${created.status}`
        );
      }
      navigate("/coupons");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!existing) return;
    const nextStatus: CouponStatus =
      existing.status === "Active" ? "Draft" : "Active";
    await toggleCouponStatus(existing.id, nextStatus);
    addActivity({
      actorName: existing.code,
      actorId: existing.id,
      actionText:
        nextStatus === "Active"
          ? "Coupon activated by admin"
          : "Coupon deactivated by admin",
      tone: nextStatus === "Active" ? "green" : "orange",
    });
    onToast(
      nextStatus === "Active"
        ? `${existing.code} is now Active`
        : `${existing.code} deactivated (moved to Draft)`
    );
    navigate("/coupons");
  };

  const handleConfirmDelete = async () => {
    if (!existing) return;
    await deleteCoupon(existing.id);
    addActivity({
      actorName: existing.code,
      actorId: existing.id,
      actionText: "Coupon deleted by admin",
      tone: "red",
    });
    setDeleteOpen(false);
    onToast(`Coupon ${existing.code} deleted`);
    navigate("/coupons");
  };

  const displayStatus: CouponStatus = existing?.status ?? deriveStatus(false);
  const redemptions = Array.isArray(existing?.redemptions)
    ? existing.redemptions
    : [];

  return (
    <div className="cpn-wrap">
      <button
        type="button"
        className="cpn-back-btn"
        onClick={() => navigate("/coupons")}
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
        <span>Coupons / {existing ? existing.code : "New coupon"}</span>
      </button>

      <div className="cpn-editor-header">
        <div className="cpn-editor-title-wrap">
          <h2 className="cpn-editor-title">
            {code.trim().toUpperCase() || "NEW COUPON"}
          </h2>
          <span className={getStatusBadgeClass(displayStatus)}>
            {displayStatus}
          </span>
        </div>

        <div className="cpn-editor-actions">
          {existing ? (
            <div className="cpn-segmented" role="group" aria-label="View mode">
              <button
                type="button"
                className={`cpn-seg-btn${readOnly ? " active" : ""}`}
                onClick={() => setReadOnly(true)}
              >
                Read
              </button>
              <button
                type="button"
                className={`cpn-seg-btn${!readOnly ? " active" : ""}`}
                onClick={() => setReadOnly(false)}
              >
                Edit
              </button>
            </div>
          ) : null}

          {existing ? (
            <button
              type="button"
              className="cpn-btn-outline danger"
              disabled={saving}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </button>
          ) : null}

          {existing ? (
            <button
              type="button"
              className="cpn-btn-outline"
              disabled={saving}
              onClick={() => {
                void handleToggleActive();
              }}
            >
              {existing.status === "Active" ? "Deactivate" : "Activate"}
            </button>
          ) : (
            <button
              type="button"
              className="cpn-btn-outline"
              disabled={saving}
              onClick={() => {
                void handleSave(true);
              }}
            >
              Save draft
            </button>
          )}

          {!readOnly ? (
            <button
              type="button"
              className="cpn-btn-primary"
              disabled={saving}
              onClick={() => {
                void handleSave(false);
              }}
            >
              {saving
                ? "Saving..."
                : existing
                  ? "Save changes"
                  : "Create coupon"}
            </button>
          ) : null}
        </div>
      </div>

      {error ? <p className="cpn-error-text">{error}</p> : null}

      <div className="cpn-editor-grid">
        <div className="cpn-editor-main">
          <div className="cpn-card">
            <h3 className="cpn-section-title">Coupon details</h3>
            <div className="cpn-two-col">
              <div className="cpn-field">
                <label htmlFor="cpn-code" className="cpn-label">
                  Coupon code
                </label>
                <input
                  id="cpn-code"
                  type="text"
                  maxLength={20}
                  className="cpn-input mono"
                  placeholder="DIWALI20"
                  disabled={readOnly}
                  value={code}
                  onChange={(e) => {
                    setCode(
                      e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                    );
                    setError(null);
                  }}
                />
                <span className="cpn-hint">
                  Letters and numbers only. Members type this code in Complete
                  Payment.
                </span>
              </div>

              <div className="cpn-field">
                <label htmlFor="cpn-desc" className="cpn-label">
                  Internal description
                </label>
                <input
                  id="cpn-desc"
                  type="text"
                  className="cpn-input"
                  placeholder="e.g. Diwali offer"
                  disabled={readOnly}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setError(null);
                  }}
                />
              </div>
            </div>

            <div className="cpn-field">
              <label htmlFor="cpn-msg" className="cpn-label">
                Message shown to member
              </label>
              <textarea
                id="cpn-msg"
                className="cpn-textarea"
                placeholder="e.g. Diwali offer applied. You save 20% on your plan."
                disabled={readOnly}
                value={messageToMember}
                onChange={(e) => setMessageToMember(e.target.value)}
              />
            </div>
          </div>

          <div className="cpn-card">
            <h3 className="cpn-section-title">Discount</h3>
            <div className="cpn-field">
              <div className="cpn-chip-group">
                {(["Percentage", "Flat"] as const).map((typeOption) => {
                  const checked = discountType === typeOption;
                  return (
                    <button
                      key={typeOption}
                      type="button"
                      disabled={readOnly}
                      className={`cpn-check-chip${checked ? " checked" : ""}`}
                      onClick={() => {
                        setDiscountType(typeOption);
                        setError(null);
                      }}
                    >
                      <span className="cpn-check-box" aria-hidden="true">
                        {checked ? "✓" : ""}
                      </span>
                      <span>
                        {typeOption === "Percentage"
                          ? "Percentage"
                          : "Flat amount (₹)"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cpn-two-col">
              <div className="cpn-field">
                <label htmlFor="cpn-val" className="cpn-label">
                  Discount value
                </label>
                <div className="cpn-affix-wrap">
                  {discountType === "Flat" ? (
                    <span className="cpn-affix-prefix" aria-hidden="true">
                      ₹
                    </span>
                  ) : null}
                  <input
                    id="cpn-val"
                    type="number"
                    min={1}
                    max={discountType === "Percentage" ? 100 : undefined}
                    className={`cpn-input${
                      discountType === "Flat" ? " has-prefix" : " has-suffix"
                    }`}
                    disabled={readOnly}
                    value={discountValue}
                    onChange={(e) => {
                      setDiscountValue(e.target.value);
                      setError(null);
                    }}
                  />
                  {discountType === "Percentage" ? (
                    <span className="cpn-affix-suffix" aria-hidden="true">
                      %
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="cpn-field">
                <label htmlFor="cpn-max" className="cpn-label">
                  Maximum discount
                </label>
                <div className="cpn-affix-wrap">
                  <span className="cpn-affix-prefix" aria-hidden="true">
                    ₹
                  </span>
                  <input
                    id="cpn-max"
                    type="number"
                    min={0}
                    className="cpn-input has-prefix"
                    placeholder={
                      discountType === "Flat" ? "Not applicable" : "No cap"
                    }
                    disabled={readOnly || discountType === "Flat"}
                    value={discountType === "Flat" ? "" : maxDiscount}
                    onChange={(e) => setMaxDiscount(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="cpn-two-col">
              <div className="cpn-field">
                <label htmlFor="cpn-min-price" className="cpn-label">
                  Minimum plan price
                </label>
                <div className="cpn-affix-wrap">
                  <span className="cpn-affix-prefix" aria-hidden="true">
                    ₹
                  </span>
                  <input
                    id="cpn-min-price"
                    type="number"
                    min={0}
                    className="cpn-input has-prefix"
                    disabled={readOnly}
                    value={minPlanPrice}
                    onChange={(e) => setMinPlanPrice(e.target.value)}
                  />
                </div>
              </div>
              <div />
            </div>

            <div className="cpn-field">
              <span className="cpn-label">Applies to</span>
              <div className="cpn-chip-group">
                {PLAN_OPTIONS.map((plan) => {
                  const checked = appliesTo.includes(plan);
                  return (
                    <button
                      key={plan}
                      type="button"
                      disabled={readOnly}
                      className={`cpn-check-chip${checked ? " checked" : ""}`}
                      onClick={() => togglePlan(plan)}
                    >
                      <span className="cpn-check-box" aria-hidden="true">
                        {checked ? "✓" : ""}
                      </span>
                      <span>
                        {plan} &bull; {formatInr(PLAN_PRICES[plan])}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cpn-callout">
              {previewsByPlan.length > 0 ? (
                previewsByPlan.map((item) => (
                  <span key={item.plan} className="cpn-callout-row">
                    {item.plan}: {formatInr(item.price)} &rarr;{" "}
                    <strong>{formatInr(item.finalPrice)}</strong>{" "}
                    {item.eligible
                      ? `(saves ${formatInr(item.discount)}${
                          item.capped ? ", the maximum" : ""
                        })`
                      : `(below minimum plan price of ${formatInr(numericMinPrice)})`}
                  </span>
                ))
              ) : (
                <span>Select Silver or Gold to preview discounted pricing.</span>
              )}
            </div>
          </div>

          <div className="cpn-card">
            <h3 className="cpn-section-title">Limits and validity</h3>
            <div className="cpn-two-col">
              <div className="cpn-field">
                <label htmlFor="cpn-total-uses" className="cpn-label">
                  Total uses
                </label>
                <input
                  id="cpn-total-uses"
                  type="number"
                  min={1}
                  className="cpn-input"
                  placeholder="Unlimited"
                  disabled={readOnly}
                  value={totalUsesLimit}
                  onChange={(e) => setTotalUsesLimit(e.target.value)}
                />
              </div>

              <div className="cpn-field">
                <label htmlFor="cpn-per-member" className="cpn-label">
                  Uses per member
                </label>
                <input
                  id="cpn-per-member"
                  type="number"
                  min={1}
                  className="cpn-input"
                  disabled={readOnly}
                  value={usesPerMember}
                  onChange={(e) => setUsesPerMember(e.target.value)}
                />
              </div>

              <div className="cpn-field">
                <label htmlFor="cpn-start" className="cpn-label">
                  Start date
                </label>
                <input
                  id="cpn-start"
                  type="date"
                  className="cpn-input"
                  disabled={readOnly}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="cpn-field">
                <label htmlFor="cpn-end" className="cpn-label">
                  End date
                </label>
                <input
                  id="cpn-end"
                  type="date"
                  className="cpn-input"
                  disabled={readOnly}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="cpn-field">
              <span className="cpn-label">Who can use it</span>
              <div className="cpn-chip-group">
                {ELIGIBILITY_OPTIONS.map((option) => {
                  const checked = eligibility === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={readOnly}
                      className={`cpn-check-chip${checked ? " checked" : ""}`}
                      onClick={() => setEligibility(option)}
                    >
                      <span className="cpn-check-box" aria-hidden="true">
                        {checked ? "✓" : ""}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cpn-toggle-row">
              <div className="cpn-toggle-copy">
                <span className="cpn-label">
                  Can be combined with other coupons
                </span>
                <span className="cpn-hint">Off by default</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={combinable}
                disabled={readOnly}
                className={`cpn-switch${combinable ? " on" : ""}`}
                onClick={() => setCombinable((prev) => !prev)}
              >
                <span className="cpn-switch-knob" />
              </button>
            </div>
          </div>

          {existing ? (
            <div className="cpn-card">
              <div className="cpn-section-head">
                <h3 className="cpn-section-title">Redemptions</h3>
                <span className="cpn-section-meta">
                  {(existing.used ?? 0).toLocaleString("en-IN")} of{" "}
                  {existing.totalUsesLimit === null
                    ? "unlimited"
                    : (existing.totalUsesLimit ?? 0).toLocaleString("en-IN")}{" "}
                  used
                </span>
              </div>

              {redemptions.length > 0 ? (
                <table className="cpn-redemption-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Plan</th>
                      <th>Paid</th>
                      <th>Discount</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {redemptions.map((entry) => (
                      <tr key={entry.id}>
                        <td>
                          <span className="cpn-member-cell">
                            <span className={`cpn-avatar ${entry.avatarTone}`}>
                              {entry.initials}
                            </span>
                            <span>{entry.memberName}</span>
                          </span>
                        </td>
                        <td>
                          <span className={getPlanBadgeClass(entry.plan)}>
                            {entry.plan}
                          </span>
                        </td>
                        <td>{formatInr(entry.paid)}</td>
                        <td>{formatInr(entry.discount)}</td>
                        <td>{entry.dateLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <span className="cpn-hint">
                  No redemption history recorded yet for this coupon.
                </span>
              )}
            </div>
          ) : null}
        </div>

        <div className="cpn-editor-side">
          <div className="cpn-card">
            <h3 className="cpn-section-title">Preview in app</h3>
            <div className="cpn-phone-frame">
              <div className="cpn-phone-bar">Complete Payment</div>
              <div className="cpn-checkout-line">
                <span>
                  {featuredPreview
                    ? `${featuredPreview.plan} • 12 months`
                    : "Select plan"}
                </span>
                <span>
                  {featuredPreview ? formatInr(featuredPreview.price) : "--"}
                </span>
              </div>
              <div className="cpn-checkout-line discount">
                <span>{code.trim().toUpperCase() || "CODE"}</span>
                <span>
                  {featuredPreview && featuredPreview.eligible
                    ? `- ${formatInr(featuredPreview.discount)}`
                    : "₹0"}
                </span>
              </div>
              <div className="cpn-checkout-line total">
                <span>Total</span>
                <span>
                  {featuredPreview
                    ? formatInr(featuredPreview.finalPrice)
                    : "--"}
                </span>
              </div>
              <div
                className={`cpn-checkout-msg${
                  featuredPreview && !featuredPreview.eligible ? " warn" : ""
                }`}
              >
                {featuredPreview && !featuredPreview.eligible
                  ? `Minimum plan price of ${formatInr(numericMinPrice)} required for this code.`
                  : messageToMember.trim() ||
                    "Your coupon savings message appears here."}
              </div>
            </div>
          </div>

          <div className="cpn-card">
            <h3 className="cpn-section-title">Performance</h3>
            <div className="cpn-detail-list">
              <div className="cpn-detail-row">
                <span className="cpn-detail-label">Status</span>
                <span className={getStatusBadgeClass(displayStatus)}>
                  {displayStatus}
                </span>
              </div>
              <div className="cpn-detail-row">
                <span className="cpn-detail-label">Used</span>
                <span className="cpn-detail-value">
                  {formatUsage(
                    existing?.used ?? 0,
                    existing
                      ? existing.totalUsesLimit
                      : totalUsesLimit
                        ? Number(totalUsesLimit)
                        : null
                  )}
                </span>
              </div>
              <div className="cpn-detail-row">
                <span className="cpn-detail-label">Discount given</span>
                <span className="cpn-detail-value">
                  {formatInr(existing?.discountGiven ?? 0)}
                </span>
              </div>
              <div className="cpn-detail-row">
                <span className="cpn-detail-label">Revenue earned</span>
                <span className="cpn-detail-value">
                  {formatInr(existing?.revenueEarned ?? 0)}
                </span>
              </div>
              <div className="cpn-detail-row">
                <span className="cpn-detail-label">Created by</span>
                <span className="cpn-detail-value">
                  {existing?.createdBy ?? "Admin"}
                </span>
              </div>
              <div className="cpn-detail-row">
                <span className="cpn-detail-label">Last edited</span>
                <span className="cpn-detail-value">
                  {existing?.lastEditedLabel ?? "Not saved yet"}
                </span>
              </div>
            </div>
          </div>

          {existing ? (
            <div className="cpn-card cpn-danger-card">
              <h3 className="cpn-danger-title">Delete coupon</h3>
              <p className="cpn-danger-text">
                Past redemptions stay on invoices. Members can no longer use
                this code.
              </p>
              <button
                type="button"
                className="cpn-btn-outline danger"
                disabled={saving}
                onClick={() => setDeleteOpen(true)}
              >
                Delete coupon
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {deleteOpen && existing ? (
        <DeleteModal
          code={existing.code}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      ) : null}
    </div>
  );
}

interface CouponsProps {
  mode?: "list" | "new" | "detail";
}

export function Coupons({ mode = "list" }: CouponsProps) {
  const { couponId } = useParams<{ couponId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addActivity } = useMembers();
  const { coupons, loading, error, deleteCoupon } = useCoupons();
  const safeCoupons = Array.isArray(coupons) ? coupons : [];

  const planDropdownRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<PlanFilterKey>("All");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<StatusTabKey>("All");
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<CouponRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        planDropdownRef.current &&
        !planDropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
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
    let active = 0;
    let expiringSoon = 0;
    let scheduled = 0;
    let expired = 0;
    let draft = 0;
    let redemptions30d = 0;
    let discountGiven = 0;
    let revenueEarned = 0;

    safeCoupons.forEach((item) => {
      if (item?.status === "Active") {
        active += 1;
        if (isExpiringWithin7Days(String(item?.endDate ?? "")))
          expiringSoon += 1;
      } else if (item?.status === "Scheduled") scheduled += 1;
      else if (item?.status === "Expired") expired += 1;
      else draft += 1;

      redemptions30d += Number(item?.redemptions30d ?? 0) || 0;
      discountGiven += Number(item?.discountGiven ?? 0) || 0;
      revenueEarned += Number(item?.revenueEarned ?? 0) || 0;
    });

    return {
      All: safeCoupons.length,
      Active: active,
      Scheduled: scheduled,
      Expired: expired,
      Draft: draft,
      expiringSoon,
      redemptions30d,
      discountGiven,
      revenueEarned,
    };
  }, [safeCoupons]);

  const filteredCoupons = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return safeCoupons.filter((item) => {
      if (activeTab !== "All" && item?.status !== activeTab) return false;
      const appliesTo = Array.isArray(item?.appliesTo) ? item.appliesTo : [];
      if (planFilter !== "All" && !appliesTo.includes(planFilter)) return false;
      if (query) {
        const match =
          String(item?.code ?? "").toLowerCase().includes(query) ||
          String(item?.description ?? "").toLowerCase().includes(query);
        if (!match) return false;
      }
      return true;
    });
  }, [safeCoupons, activeTab, planFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCoupons.slice(start, start + PAGE_SIZE);
  }, [filteredCoupons, safePage]);

  if (mode === "new") {
    return (
      <>
        <CouponEditor
          key="new-coupon"
          initialReadOnly={false}
          onToast={setToast}
        />
        {toast ? <div className="cpn-toast">{toast}</div> : null}
      </>
    );
  }

  if (mode === "detail" || couponId) {
    const selected = safeCoupons.find((item) => item.id === couponId);
    if (!selected) {
      return (
        <div className="cpn-wrap">
          <button
            type="button"
            className="cpn-back-btn"
            onClick={() => navigate("/coupons")}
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
            <span>Coupons</span>
          </button>
          <div className="cpn-card">
            {loading ? "Loading coupon..." : "Coupon not found."}
          </div>
        </div>
      );
    }

    const startReadOnly = searchParams.get("view") === "read";
    return (
      <>
        <CouponEditor
          key={`${selected.id}-${startReadOnly ? "read" : "edit"}`}
          existing={selected}
          initialReadOnly={startReadOnly}
          onToast={setToast}
        />
        {toast ? <div className="cpn-toast">{toast}</div> : null}
      </>
    );
  }

  const startIndex =
    filteredCoupons.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredCoupons.length);

  const tabItems: ReadonlyArray<{ key: StatusTabKey; label: string }> = [
    { key: "All", label: `All ${counts.All}` },
    { key: "Active", label: `Active ${counts.Active}` },
    { key: "Scheduled", label: `Scheduled ${counts.Scheduled}` },
    { key: "Expired", label: `Expired ${counts.Expired}` },
    { key: "Draft", label: `Draft ${counts.Draft}` },
  ];

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteCoupon(pendingDelete.id);
    addActivity({
      actorName: pendingDelete.code,
      actorId: pendingDelete.id,
      actionText: "Coupon deleted by admin",
      tone: "red",
    });
    setPendingDelete(null);
    setToast(`Coupon ${pendingDelete.code} deleted`);
  };

  return (
    <div className="cpn-wrap">
      <div className="cpn-page-head">
        <p className="cpn-page-subtitle">
          Discount codes members can apply when they buy Silver or Gold on
          Upgrade Plan.
        </p>
        <span className="cpn-sample-tag">Live data</span>
      </div>

      {error ? (
        <p className="cpn-error-text" role="alert">
          {error}
        </p>
      ) : null}

      <div className="cpn-kpi-grid">
        <div className="cpn-kpi-card">
          <span className="cpn-kpi-label">Active coupons</span>
          <span className="cpn-kpi-value">{counts.Active}</span>
          <span className="cpn-kpi-sub">
            {counts.expiringSoon > 0
              ? `${counts.expiringSoon} expires this week`
              : "None expiring this week"}
          </span>
        </div>
        <div className="cpn-kpi-card">
          <span className="cpn-kpi-label">Redemptions, 30 days</span>
          <span className="cpn-kpi-value">
            {counts.redemptions30d.toLocaleString("en-IN")}
          </span>
          <span className="cpn-kpi-sub positive">Across active offers</span>
        </div>
        <div className="cpn-kpi-card">
          <span className="cpn-kpi-label">Discount given</span>
          <span className="cpn-kpi-value">
            {formatInr(counts.discountGiven)}
          </span>
          <span className="cpn-kpi-sub">Last 30 days</span>
        </div>
        <div className="cpn-kpi-card">
          <span className="cpn-kpi-label">Revenue with coupons</span>
          <span className="cpn-kpi-value">
            {formatCompactInr(counts.revenueEarned)}
          </span>
          <span className="cpn-kpi-sub">From redemptions</span>
        </div>
      </div>

      <div className="cpn-card cpn-toolbar-card">
        <div className="cpn-toolbar-top">
          <button
            type="button"
            className="cpn-btn-create"
            onClick={() => navigate("/coupons/new")}
          >
            + Create coupon
          </button>

          <div className="cpn-controls-right">
            <form
              className="cpn-search-form"
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
              }}
            >
              <input
                type="text"
                className="cpn-search-input"
                placeholder="Search code or description"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                aria-label="Search coupons"
              />
              <button
                type="submit"
                className="cpn-search-btn"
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

            <div className="cpn-dropdown" ref={planDropdownRef}>
              <button
                type="button"
                className={`cpn-dropdown-trigger${dropdownOpen ? " open" : ""}${
                  planFilter !== "All" ? " selected" : ""
                }`}
                aria-haspopup="listbox"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((prev) => !prev)}
              >
                <span>Plan: {planFilter}</span>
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
                  {dropdownOpen ? (
                    <path d="M18 15l-6-6-6 6" />
                  ) : (
                    <path d="M6 9l6 6 6-6" />
                  )}
                </svg>
              </button>

              {dropdownOpen ? (
                <div
                  className="cpn-dropdown-menu"
                  role="listbox"
                  aria-label="Filter by plan"
                >
                  {(["All", "Silver", "Gold"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="option"
                      aria-selected={planFilter === option}
                      className={`cpn-dropdown-option${
                        planFilter === option ? " active" : ""
                      }`}
                      onClick={() => {
                        setPlanFilter(option);
                        setDropdownOpen(false);
                        setPage(1);
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="cpn-tabs-row" role="tablist" aria-label="Coupon status">
          {tabItems.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`cpn-tab-pill${activeTab === tab.key ? " active" : ""}`}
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

      <div className="cpn-table-card">
        <div className="cpn-table-scroll">
          <table className="cpn-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Description</th>
                <th>Discount</th>
                <th>Applies to</th>
                <th>Used</th>
                <th>Valid</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length > 0 ? (
                pagedRows.map((coupon) => {
                  const appliesTo = Array.isArray(coupon?.appliesTo)
                    ? coupon.appliesTo
                    : [];
                  return (
                    <tr key={coupon.id}>
                      <td>
                        <span className="cpn-code-chip" title={coupon.code}>
                          {coupon.code}
                        </span>
                      </td>
                      <td>{coupon.description}</td>
                      <td>
                        {formatCouponDiscountSummary(
                          coupon.discountType,
                          coupon.discountValue,
                          coupon.maxDiscount
                        )}
                      </td>
                      <td>
                        <div className="cpn-plan-stack">
                          {appliesTo.map((plan) => (
                            <span
                              key={`${coupon.id}-${plan}`}
                              className={getPlanBadgeClass(plan)}
                            >
                              {plan}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        {formatUsage(
                          coupon.used ?? 0,
                          coupon.totalUsesLimit ?? null
                        )}
                      </td>
                      <td>
                        {formatCouponValidity(
                          coupon.startDate ?? "",
                          coupon.endDate ?? "",
                          coupon.status
                        )}
                      </td>
                      <td>
                        <span className={getStatusBadgeClass(coupon.status)}>
                          {coupon.status}
                        </span>
                      </td>
                      <td>
                        <div className="cpn-actions-cell">
                          <button
                            type="button"
                            className="cpn-action-btn"
                            onClick={() =>
                              navigate(`/coupons/${coupon.id}?view=read`)
                            }
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="cpn-action-btn"
                            onClick={() => navigate(`/coupons/${coupon.id}`)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="cpn-action-btn danger"
                            onClick={() => setPendingDelete(coupon)}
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
                  <td colSpan={8} className="cpn-empty-row">
                    {loading
                      ? "Loading coupons..."
                      : "No coupons match your search or selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredCoupons.length > 0 ? (
        <div className="cpn-pagination">
          <span className="cpn-page-summary">
            Showing {startIndex} to {endIndex} of {filteredCoupons.length}
          </span>
          <div className="cpn-page-controls">
            <button
              type="button"
              className="cpn-page-btn"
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
                <span key={`cpn-gap-${idx}`} className="cpn-page-ellipsis">
                  ...
                </span>
              ) : (
                <button
                  key={`cpn-page-${item}`}
                  type="button"
                  className={`cpn-page-btn${safePage === item ? " active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              className="cpn-page-btn"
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

      {pendingDelete ? (
        <DeleteModal
          code={pendingDelete.code}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      ) : null}

      {toast ? <div className="cpn-toast">{toast}</div> : null}
    </div>
  );
}