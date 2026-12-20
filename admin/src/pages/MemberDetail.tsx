import { type FormEvent, type ReactNode, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowUpDown,
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  Clock,
  CornerUpRight,
  Droplets,
  Flame,
  Gauge,
  Glasses,
  Globe,
  GraduationCap,
  Heart,
  Home,
  IndianRupee,
  Mail,
  Map,
  MapPin,
  Phone,
  Smile,
  User,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { DataTable, type TableColumn } from "../components/DataTable";
import {
  type MemberProfileUpdate,
  useMembers,
} from "../context/MembersContext";
import type {
  MemberRecord,
  MemberRequestItem,
  MemberSubscriptionRecord,
  RequestCategory,
} from "../types/member";

type DetailTabKey =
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

const DETAIL_TABS: ReadonlyArray<{ key: DetailTabKey; label: string }> = [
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

const REQUEST_CATEGORIES: ReadonlyArray<RequestCategory> = [
  "Accepted",
  "Received",
  "Sent",
  "Declined",
];

const REQUEST_PAGE_SIZE = 6;

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function planBadgeClass(plan: "Gold" | "Silver" | "Free"): string {
  if (plan === "Gold") return "ms-badge ms-badge-gold";
  if (plan === "Silver") return "ms-badge ms-badge-silver";
  return "ms-badge ms-badge-free";
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="ms-info-item">
      <div className="ms-info-icon">{icon}</div>
      <div className="ms-info-text">
        <span className="ms-info-label">{label}</span>
        <span className="ms-info-value">{value}</span>
      </div>
    </div>
  );
}

function EditProfileModal({
  member,
  onClose,
  onSave,
}: {
  member: MemberRecord;
  onClose: () => void;
  onSave: (updates: MemberProfileUpdate) => void;
}) {
  const [name, setName] = useState(member.name);
  const [age, setAge] = useState(String(member.age));
  const [city, setCity] = useState(member.city);
  const [mobile, setMobile] = useState(member.personal.mobile);
  const [email, setEmail] = useState(member.personal.email);
  const [education, setEducation] = useState(
    member.educationProfession.education
  );
  const [profession, setProfession] = useState(
    member.educationProfession.profession
  );
  const [about, setAbout] = useState(member.about);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedAge = Number.parseInt(age, 10);
    onSave({
      name: name.trim() || member.name,
      age: Number.isFinite(parsedAge) && parsedAge >= 18 ? parsedAge : member.age,
      city: city.trim() || member.city,
      mobile: mobile.trim() || member.personal.mobile,
      email: email.trim() || member.personal.email,
      education: education.trim() || member.educationProfession.education,
      profession: profession.trim() || member.educationProfession.profession,
      about: about.trim() || member.about,
    });
  };

  return (
    <div
      className="ms-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Member Profile"
    >
      <div className="ms-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="ms-modal-header">
          <h3 className="ms-modal-title">Edit Profile — {member.id}</h3>
          <button
            type="button"
            className="ms-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="ms-modal-body">
            <div className="ms-form-row-2">
              <div>
                <label className="ms-field-label" htmlFor="edit-name">
                  Full Name
                </label>
                <input
                  id="edit-name"
                  className="ms-field-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="ms-field-label" htmlFor="edit-age">
                  Age
                </label>
                <input
                  id="edit-age"
                  type="number"
                  min={18}
                  max={80}
                  className="ms-field-input"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
            </div>

            <div className="ms-form-row-2">
              <div>
                <label className="ms-field-label" htmlFor="edit-city">
                  City
                </label>
                <input
                  id="edit-city"
                  className="ms-field-input"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div>
                <label className="ms-field-label" htmlFor="edit-mobile">
                  Mobile
                </label>
                <input
                  id="edit-mobile"
                  className="ms-field-input"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="ms-field-label" htmlFor="edit-email">
                Email
              </label>
              <input
                id="edit-email"
                type="email"
                className="ms-field-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="ms-form-row-2">
              <div>
                <label className="ms-field-label" htmlFor="edit-edu">
                  Education
                </label>
                <input
                  id="edit-edu"
                  className="ms-field-input"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                />
              </div>
              <div>
                <label className="ms-field-label" htmlFor="edit-prof">
                  Profession
                </label>
                <input
                  id="edit-prof"
                  className="ms-field-input"
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="ms-field-label" htmlFor="edit-about">
                About
              </label>
              <textarea
                id="edit-about"
                className="ms-field-textarea"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
              />
            </div>
          </div>

          <div className="ms-modal-footer">
            <button
              type="button"
              className="ms-btn-outline"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="ms-btn-orange">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MemberDetail() {
  const navigate = useNavigate();
  const { memberId } = useParams<{ memberId: string }>();
  const {
    members,
    toggleMemberSuspension,
    togglePhotoVisibility,
    updateMemberProfile,
  } = useMembers();

  const [activeTab, setActiveTab] = useState<DetailTabKey>("personal");
  const [requestTab, setRequestTab] = useState<RequestCategory>("Accepted");
  const [requestPage, setRequestPage] = useState(1);

  const [messageOpen, setMessageOpen] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const member = useMemo(
    () => members.find((item) => item.id === memberId) ?? members[0],
    [members, memberId]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  if (!member) {
    return (
      <div className="ms-detail-page">
        <button
          type="button"
          className="ms-back-link"
          onClick={() => navigate("/members")}
        >
          <ChevronLeft size={18} />
          <span>All Members</span>
        </button>
        <div className="ms-section-card">Member not found.</div>
      </div>
    );
  }

  const filteredRequests = member.requests.filter(
    (req) => req.category === requestTab
  );
  const pagedRequests = filteredRequests.slice(
    (requestPage - 1) * REQUEST_PAGE_SIZE,
    requestPage * REQUEST_PAGE_SIZE
  );

  const subscriptionColumns: ReadonlyArray<
    TableColumn<MemberSubscriptionRecord>
  > = [
    {
      key: "plan",
      header: "Plan",
      render: (row) => (
        <span className={planBadgeClass(row.plan)}>{row.plan}</span>
      ),
    },
    { key: "amount", header: "Amount", render: (row) => row.amount },
    { key: "method", header: "Method", render: (row) => row.method },
    {
      key: "upiReference",
      header: "UPI Reference",
      render: (row) => row.upiReference,
    },
    { key: "started", header: "Started", render: (row) => row.started },
    { key: "ends", header: "Ends", render: (row) => row.ends },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={`ms-badge ${row.status === "Active" ? "ms-badge-green" : "ms-badge-red"}`}
        >
          {row.status}
        </span>
      ),
    },
  ];

  const requestColumns: ReadonlyArray<TableColumn<MemberRequestItem>> = [
    { key: "userId", header: "User ID", render: (row) => row.userId },
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "age", header: "Age", render: (row) => row.age },
    { key: "managedBy", header: "Managed By", render: (row) => row.managedBy },
    { key: "subCaste", header: "Sub Caste", render: (row) => row.subCaste },
    { key: "dateLabel", header: requestTab, render: (row) => row.dateLabel },
    {
      key: "plan",
      header: "Plan",
      render: (row) => (
        <span className={planBadgeClass(row.plan)}>{row.plan}</span>
      ),
    },
    {
      key: "view",
      header: "View",
      render: (row) => (
        <button
          type="button"
          className="ms-btn-view"
          onClick={() => {
            const target = row.targetMemberId ?? row.userId;
            if (members.some((m) => m.id === target)) {
              navigate(`/members/${target}`);
              setActiveTab("personal");
            } else {
              showToast(`Preview profile ${row.userId} not in mock dataset.`);
            }
          }}
        >
          View
        </button>
      ),
    },
  ];

  const verificationLabel =
    member.verificationStatus === "Verified"
      ? "ID Verified"
      : member.verificationStatus === "Pending"
        ? "ID Pending"
        : "Not Submitted";
  const verificationBadge =
    member.verificationStatus === "Verified"
      ? "ms-badge ms-badge-green"
      : member.verificationStatus === "Pending"
        ? "ms-badge ms-badge-amber"
        : "ms-badge ms-badge-red";

  const shortProfession = member.educationProfession.profession.includes(",")
    ? member.educationProfession.profession.split(",").slice(-1)[0].trim()
    : member.educationProfession.profession;

  return (
    <div className="ms-detail-page">
      <button
        type="button"
        className="ms-back-link"
        onClick={() => navigate("/members")}
      >
        <ChevronLeft size={18} />
        <span>All Members</span>
      </button>

      {/* Summary Header Card */}
      <div className="ms-profile-hero-card">
        <div className="ms-profile-hero-left">
          <div className="ms-hero-avatar">
            {member.avatarUrl ? (
              <img src={member.avatarUrl} alt={member.name} />
            ) : (
              getInitials(member.name)
            )}
          </div>

          <div className="ms-hero-info">
            <h2 className="ms-hero-name">{member.name}</h2>
            <div className="ms-hero-meta">
              {member.id} &nbsp;•&nbsp; {member.age} &nbsp;•&nbsp; {member.city}{" "}
              &nbsp;•&nbsp; {shortProfession} &nbsp;•&nbsp; Managed by{" "}
              {member.managedBy}
            </div>
            <div className="ms-hero-badges">
              <span className={verificationBadge}>{verificationLabel}</span>
              <span className={planBadgeClass(member.plan)}>{member.plan}</span>
              <span
                className={`ms-badge ${member.accountStatus === "Active" ? "ms-badge-green" : "ms-badge-red"}`}
              >
                {member.accountStatus}
              </span>
            </div>
          </div>
        </div>

        <div className="ms-hero-actions">
          <button
            type="button"
            className="ms-btn-outline"
            onClick={() => {
              setMessageText("");
              setMessageOpen(true);
            }}
          >
            Send Message
          </button>
          <button
            type="button"
            className="ms-btn-suspend"
            onClick={() => setSuspendOpen(true)}
          >
            {member.accountStatus === "Active" ? "Suspend" : "Unsuspend"}
          </button>
          <button
            type="button"
            className="ms-btn-orange"
            onClick={() => setEditOpen(true)}
          >
            Edit Profile
          </button>
        </div>
      </div>

      {/* Horizontal Underline Tabs */}
      <div className="ms-tabs-bar" role="tablist" aria-label="Member sections">
        {DETAIL_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`ms-tab-btn${activeTab === tab.key ? " ms-tab-btn-active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 2.1 Personal Details */}
      {activeTab === "personal" ? (
        <>
          <div className="ms-section-card">
            <h3 className="ms-section-title">About</h3>
            <p className="ms-about-copy">{member.about}</p>
          </div>

          <div className="ms-section-card">
            <h3 className="ms-section-title">Details</h3>
            <div className="ms-grid-4">
              <div className="ms-info-col">
                <InfoRow
                  icon={<Phone size={15} />}
                  label="Mobile"
                  value={member.personal.mobile}
                />
                <InfoRow
                  icon={<Mail size={15} />}
                  label="Email"
                  value={member.personal.email}
                />
                <InfoRow
                  icon={<Calendar size={15} />}
                  label="Date of Birth"
                  value={member.personal.dob}
                />
                <InfoRow
                  icon={<Clock size={15} />}
                  label="Time of Birth"
                  value={member.personal.timeOfBirth}
                />
              </div>

              <div className="ms-info-col">
                <InfoRow
                  icon={<MapPin size={15} />}
                  label="Place of Birth"
                  value={member.personal.placeOfBirth}
                />
                <InfoRow
                  icon={<Users size={15} />}
                  label="Sub Caste"
                  value={member.subCaste}
                />
                <InfoRow
                  icon={<User size={15} />}
                  label="Gender"
                  value={member.gender}
                />
                <InfoRow
                  icon={<Heart size={15} />}
                  label="Marital Status"
                  value={member.personal.maritalStatus}
                />
              </div>

              <div className="ms-info-col">
                <InfoRow
                  icon={<Droplets size={15} />}
                  label="Blood Group"
                  value={member.personal.bloodGroup}
                />
                <InfoRow
                  icon={<Smile size={15} />}
                  label="Complexion"
                  value={member.personal.complexion}
                />
                <InfoRow
                  icon={<ArrowUpDown size={15} />}
                  label="Height"
                  value={member.personal.height}
                />
                <InfoRow
                  icon={<Gauge size={15} />}
                  label="Weight"
                  value={member.personal.weight}
                />
              </div>

              <div className="ms-info-col">
                <InfoRow
                  icon={<Flame size={15} />}
                  label="Manglik"
                  value={member.personal.manglik}
                />
                <InfoRow
                  icon={<User size={15} />}
                  label="Physical Disability"
                  value={member.personal.physicalDisability}
                />
                <InfoRow
                  icon={<Utensils size={15} />}
                  label="Diet"
                  value={member.personal.diet}
                />
                <InfoRow
                  icon={<Glasses size={15} />}
                  label="Spectacles"
                  value={member.personal.spectacles}
                />
              </div>
            </div>
          </div>
        </>
      ) : null}

      {/* 2.2 Address */}
      {activeTab === "address" ? (
        <div className="ms-section-card">
          <h3 className="ms-section-title">Address</h3>
          <div className="ms-grid-2">
            <div className="ms-info-col">
              <InfoRow
                icon={<Globe size={15} />}
                label="Country"
                value={member.address.country}
              />
              <InfoRow
                  icon={}
                  label="State"
                  value={member.address.state}
                />
              <InfoRow
                icon={<Building2 size={15} />}
                label="City"
                value={member.address.city}
              />
              <InfoRow
                icon={<CornerUpRight size={15} />}
                label="Landmark"
                value={member.address.landmark}
              />
            </div>

            <div className="ms-info-col">
              <InfoRow
                icon={<Home size={15} />}
                label="House/Flat no"
                value={member.address.houseFlatNo}
              />
              <InfoRow
                icon={<MapPin size={15} />}
                label="PINCODE"
                value={member.address.pincode}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* 2.3 Family */}
      {activeTab === "family" ? (
        <div className="ms-section-card">
          <h3 className="ms-section-title">Family</h3>
          <div className="ms-grid-3">
            <div className="ms-info-col">
              <InfoRow
                icon={<User size={15} />}
                label="Father's Name"
                value={member.family.fatherName}
              />
              <InfoRow
                icon={<User size={15} />}
                label="Mother's Name"
                value={member.family.motherName}
              />
              <InfoRow
                icon={<Phone size={15} />}
                label="Father's/Mother's Mobile No."
                value={member.family.parentMobile}
              />
            </div>

            <div className="ms-info-col">
              <InfoRow
                icon={<Users size={15} />}
                label="Brother"
                value={member.family.brothers}
              />
              <InfoRow
                icon={<Users size={15} />}
                label="Sister"
                value={member.family.sisters}
              />
              <InfoRow
                icon={<MapPin size={15} />}
                label="Family Native Region"
                value={member.family.nativeRegion}
              />
            </div>

            <div className="ms-info-col">
              <InfoRow
                icon={<MapPin size={15} />}
                label="Family Native Village/Town"
                value={member.family.nativeVillage}
              />
              <InfoRow
                icon={<IndianRupee size={15} />}
                label="Family Wealth"
                value={member.family.wealth}
              />
              <InfoRow
                icon={<Users size={15} />}
                label="Family Relatives"
                value={member.family.relatives}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* 2.4 Education & Profession */}
      {activeTab === "education" ? (
        <div className="ms-section-card">
          <h3 className="ms-section-title">Education & Profession</h3>
          <div className="ms-grid-1">
            <InfoRow
              icon={<GraduationCap size={15} />}
              label="Education"
              value={member.educationProfession.education}
            />
            <InfoRow
              icon={<Briefcase size={15} />}
              label="Profession"
              value={member.educationProfession.profession}
            />
            <InfoRow
              icon={<MapPin size={15} />}
              label="Job Location"
              value={member.educationProfession.jobLocation}
            />
            <InfoRow
              icon={<IndianRupee size={15} />}
              label="Annual Income (approx.)"
              value={member.educationProfession.annualIncome}
            />
          </div>
        </div>
      ) : null}

      {/* 2.5 Photos */}
      {activeTab === "photos" ? (
        <div className="ms-section-card">
          <h3 className="ms-section-title">Photos</h3>
          <div className="ms-photos-grid">
            {member.photos.map((photo) => (
              <div key={photo.id} className="ms-photo-tile">
                <div
                  className={`ms-photo-frame${photo.visible ? "" : " ms-photo-frame-hidden"}`}
                >
                  {photo.url ? (
                    <img src={photo.url} alt={photo.label} />
                  ) : (
                    <>
                      <User size={48} strokeWidth={1.5} />
                      <span style={{ fontSize: 12, fontWeight: 600 }}>
                        {member.name} · {photo.label}
                      </span>
                    </>
                  )}
                  {!photo.visible ? (
                    <span className="ms-photo-badge">Hidden</span>
                  ) : null}
                </div>

                <button
                  type="button"
                  className={`ms-photo-toggle-btn${photo.visible ? "" : " ms-photo-toggle-btn-off"}`}
                  onClick={() => {
                    togglePhotoVisibility(member.id, photo.id);
                    showToast(
                      photo.visible
                        ? `${photo.label} visibility restricted.`
                        : `${photo.label} visibility turned on.`
                    );
                  }}
                >
                  {photo.visible ? "Restrict Visibility" : "Turn On Visibility"}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* 2.6 Partner Preferences */}
      {activeTab === "preferences" ? (
        <div className="ms-section-card">
          <h3 className="ms-section-title">Expectations</h3>
          <div className="ms-grid-3">
            <div className="ms-info-col">
              <InfoRow
                icon={<User size={15} />}
                label="Age"
                value={member.expectations.age}
              />
              <InfoRow
                icon={<ArrowUpDown size={15} />}
                label="Height"
                value={member.expectations.height}
              />
              <InfoRow
                icon={<Utensils size={15} />}
                label="Diet"
                value={member.expectations.diet}
              />
              <InfoRow
                icon={<Heart size={15} />}
                label="Marital Status"
                value={member.expectations.maritalStatus}
              />
            </div>

            <div className="ms-info-col">
              <InfoRow
                icon={<Users size={15} />}
                label="Caste"
                value={member.expectations.caste}
              />
              <InfoRow
                icon={<Flame size={15} />}
                label="Manglik"
                value={member.expectations.manglik}
              />
              <InfoRow
                icon={<Globe size={15} />}
                label="Preferred Country"
                value={member.expectations.preferredCountry}
              />
              <InfoRow
                icon={<MapPin size={15} />}
                label="Preferred City"
                value={member.expectations.preferredCity}
              />
            </div>

            <div className="ms-info-col">
              <InfoRow
                icon={<GraduationCap size={15} />}
                label="Education"
                value={member.expectations.education}
              />
              <InfoRow
                icon={<IndianRupee size={15} />}
                label="Earning"
                value={member.expectations.earning}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* 2.7 Subscription */}
      {activeTab === "subscription" ? (
        <DataTable
          columns={subscriptionColumns}
          data={member.subscriptions}
          rowKey={(row) => row.id}
          emptyMessage="No subscription history for this member."
        />
      ) : null}

      {/* 2.8 Requests */}
      {activeTab === "requests" ? (
        <div>
          <div className="ms-req-pills" role="tablist" aria-label="Request type">
            {REQUEST_CATEGORIES.map((category) => {
              const count = member.requestTotals[category];
              const active = requestTab === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`ms-req-pill${active ? " ms-req-pill-active" : ""}`}
                  onClick={() => {
                    setRequestTab(category);
                    setRequestPage(1);
                  }}
                >
                  {category} ({count})
                </button>
              );
            })}
          </div>

          <DataTable
            columns={requestColumns}
            data={pagedRequests}
            rowKey={(row) => row.id}
            emptyMessage={`No ${requestTab.toLowerCase()} requests.`}
            page={requestPage}
            pageSize={REQUEST_PAGE_SIZE}
            totalItems={filteredRequests.length}
            onPageChange={setRequestPage}
          />
        </div>
      ) : null}

      {/* Placeholder tabs until 2.9 and 2.10 designs are shared */}
      {activeTab === "reports" ? (
        <div className="ms-section-card">
          <h3 className="ms-section-title">Reports</h3>
          <p className="ms-about-copy">
            Ready for the Reports tab layout (`2.9`).
          </p>
        </div>
      ) : null}

      {activeTab === "activity" ? (
        <div className="ms-section-card">
          <h3 className="ms-section-title">Activity Log</h3>
          <p className="ms-about-copy">
            Ready for the Activity Log tab layout (`2.10`).
          </p>
        </div>
      ) : null}

      {/* Send Message Modal */}
      {messageOpen ? (
        <div
          className="ms-modal-backdrop"
          onClick={() => setMessageOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Send message"
        >
          <div className="ms-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="ms-modal-header">
              <h3 className="ms-modal-title">Send Message to {member.name}</h3>
              <button
                type="button"
                className="ms-modal-close"
                onClick={() => setMessageOpen(false)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>
            <div className="ms-modal-body">
              <label className="ms-field-label" htmlFor="admin-msg-input">
                Message
              </label>
              <textarea
                id="admin-msg-input"
                className="ms-field-textarea"
                placeholder="Write a notification or support message..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
              />
            </div>
            <div className="ms-modal-footer">
              <button
                type="button"
                className="ms-btn-outline"
                onClick={() => setMessageOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ms-btn-orange"
                disabled={!messageText.trim()}
                onClick={() => {
                  setMessageOpen(false);
                  showToast(`Message queued for ${member.name}.`);
                }}
              >
                Send
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Suspend / Unsuspend Confirmation Modal */}
      {suspendOpen ? (
        <div
          className="ms-modal-backdrop"
          onClick={() => setSuspendOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm status update"
        >
          <div className="ms-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="ms-modal-header">
              <h3 className="ms-modal-title">
                {member.accountStatus === "Active"
                  ? "Suspend Member?"
                  : "Restore Member?"}
              </h3>
              <button
                type="button"
                className="ms-modal-close"
                onClick={() => setSuspendOpen(false)}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>
            <div className="ms-modal-body">
              <p className="ms-about-copy">
                {member.accountStatus === "Active"
                  ? `Suspending ${member.name} (${member.id}) will hide their profile from discovery until restored.`
                  : `Restoring ${member.name} (${member.id}) will mark the account as Active again.`}
              </p>
            </div>
            <div className="ms-modal-footer">
              <button
                type="button"
                className="ms-btn-outline"
                onClick={() => setSuspendOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ms-btn-orange"
                onClick={() => {
                  const next = toggleMemberSuspension(member.id);
                  setSuspendOpen(false);
                  if (next) {
                    showToast(
                      next === "Suspended"
                        ? `${member.name} suspended.`
                        : `${member.name} restored to Active.`
                    );
                  }
                }}
              >
                {member.accountStatus === "Active" ? "Suspend" : "Restore"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Edit Profile Modal */}
      {editOpen ? (
        <EditProfileModal
          member={member}
          onClose={() => setEditOpen(false)}
          onSave={(updates) => {
            updateMemberProfile(member.id, updates);
            setEditOpen(false);
            showToast("Member profile updated.");
          }}
        />
      ) : null}

      {toast ? (
        <div className="ms-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}