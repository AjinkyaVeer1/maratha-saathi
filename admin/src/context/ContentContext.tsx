import { createContext, type ReactNode, useContext, useState } from "react";

export type ContentStatus = "Live" | "Draft";

export type AppPlacement =
  | "Profile screen"
  | "Sign-up"
  | "Help & Support"
  | "Upgrade Plan"
  | "Payment"
  | "View Profile"
  | "Splash";

export interface ContentVersionSnapshot {
  version: string;
  dateLabel: string;
  effectiveFrom: string;
  title: string;
  contentHtml: string;
  updatedBy: string;
  status: ContentStatus;
}

export interface ContentPageRecord {
  id: string;
  title: string;
  slug: string;
  version: string;
  status: ContentStatus;
  placements: AppPlacement[];
  effectiveFrom: string;
  askReaccept: boolean;
  isSystemRequired: boolean;
  contentHtml: string;
  lastUpdatedLabel: string;
  updatedAtMs: number;
  updatedBy: string;
  versions: ContentVersionSnapshot[];
}

export interface ContentPageInput {
  title: string;
  slug: string;
  status: ContentStatus;
  placements: AppPlacement[];
  effectiveFrom: string;
  askReaccept: boolean;
  contentHtml: string;
}

interface ContentContextValue {
  pages: ContentPageRecord[];
  createPage: (input: ContentPageInput) => ContentPageRecord;
  updatePage: (
    id: string,
    input: ContentPageInput,
    options: { publishNewVersion: boolean }
  ) => ContentPageRecord | null;
  deletePage: (id: string) => void;
}

const ContentContext = createContext<ContentContextValue | null>(null);

const CURRENT_ADMIN_SHORT = "Tanmay K.";

export function formatIsoToDisplayDate(isoDate: string): string {
  if (!isoDate) return "--";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function bumpVersion(
  current: string,
  previousStatus: ContentStatus,
  nextStatus: ContentStatus
): string {
  const match = current.match(/^v(\d+)\.(\d+)$/i);
  if (!match) return nextStatus === "Live" ? "v1.0" : "v0.1";

  const major = Number.parseInt(match[1], 10);
  const minor = Number.parseInt(match[2], 10);

  if (previousStatus === "Draft" && nextStatus === "Live" && major === 0) {
    return "v1.0";
  }
  return `v${major}.${minor + 1}`;
}

function buildInitialPages(): ContentPageRecord[] {
  const privacyHtml = `<h2>1. What we collect</h2>
<p>We collect the details you provide while creating your profile: name, date of birth, address, family details, education, profession, profile photos, and your government ID (PAN Card) for verification. We also collect your mobile number to sign you in securely.</p>
<h2>2. How we use your details</h2>
<p>Your profile is shown to other members according to your privacy settings. Your PAN Card number and uploaded ID copy are used only for identity verification by authorized admins and are never shown to other members.</p>
<h2>3. Who can see your photos</h2>
<p>Free members see blurred photos. Paid members can view photos of profiles they have connected with. You can update visibility or request changes at any time from Manage Photo.</p>
<h2>4. Deleting your data</h2>
<p>You can delete your profile from the app. Your data is removed within 30 days, except records we must retain for payments, GST invoices, and legal compliance.</p>
<h2>5. Contact us</h2>
<p>Write to <a href="mailto:support@marathasaathi.com">support@marathasaathi.com</a> for any privacy question.</p>`;

  const termsHtml = `<h2>1. Eligibility</h2>
<p>Maratha Saathi is intended for adults legally eligible for marriage under Indian law creating a genuine profile for themselves or a family member.</p>
<h2>2. Account responsibility</h2>
<p>You agree to provide accurate biodata, contact details, and photos. Misleading, duplicate, or fraudulent profiles may be suspended without prior notice.</p>
<h2>3. Respectful conduct</h2>
<p>Harassment, abusive messages, solicitation, or sharing another member's personal details outside the platform is strictly prohibited.</p>
<h2>4. Subscriptions and billing</h2>
<p>Paid memberships (Silver and Gold) grant access to additional contact and messaging features for the selected plan duration. All prices include applicable GST.</p>`;

  return [
    {
      id: "cnt-privacy",
      title: "Privacy Policy",
      slug: "/privacy-policy",
      version: "v3.2",
      status: "Live",
      placements: ["Profile screen", "Sign-up"],
      effectiveFrom: "2026-10-12",
      askReaccept: true,
      isSystemRequired: true,
      contentHtml: privacyHtml,
      lastUpdatedLabel: "12 Oct 2026",
      updatedAtMs: Date.parse("2026-10-12T10:00:00Z"),
      updatedBy: "Tanmay K.",
      versions: [
        {
          version: "v3.2",
          dateLabel: "12 Oct 2026",
          effectiveFrom: "2026-10-12",
          title: "Privacy Policy",
          contentHtml: privacyHtml,
          updatedBy: "Tanmay K.",
          status: "Live",
        },
        {
          version: "v3.1",
          dateLabel: "4 Jul 2026",
          effectiveFrom: "2026-07-04",
          title: "Privacy Policy",
          contentHtml: `<h2>1. What we collect</h2>
<p>We collect profile details, photos, mobile number, and PAN Card verification information to operate the matchmaking platform safely.</p>
<h2>2. Photo privacy</h2>
<p>Members control photo visibility inside Manage Photo. Restricted images remain hidden from regular browsing.</p>
<h2>3. Data retention</h2>
<p>Deleted profiles are purged within 30 days, excluding statutory billing records.</p>`,
          updatedBy: "Tanmay K.",
          status: "Live",
        },
        {
          version: "v3.0",
          dateLabel: "2 Mar 2026",
          effectiveFrom: "2026-03-02",
          title: "Privacy Policy",
          contentHtml: `<h2>1. Overview</h2>
<p>Updated privacy terms introducing encrypted document storage for identity verification and clearer member data controls.</p>`,
          updatedBy: "Shantanu G.",
          status: "Live",
        },
        {
          version: "v2.0",
          dateLabel: "14 Jan 2026",
          effectiveFrom: "2026-01-14",
          title: "Privacy Policy",
          contentHtml: `<h2>1. Initial 2026 policy</h2>
<p>Standard privacy disclosures covering profile visibility, messaging safety, and support email contact.</p>`,
          updatedBy: "Tanmay K.",
          status: "Live",
        },
      ],
    },
    {
      id: "cnt-terms",
      title: "Terms of Services",
      slug: "/terms-of-services",
      version: "v4.0",
      status: "Live",
      placements: ["Profile screen", "Sign-up"],
      effectiveFrom: "2026-10-12",
      askReaccept: true,
      isSystemRequired: true,
      contentHtml: termsHtml,
      lastUpdatedLabel: "12 Oct 2026",
      updatedAtMs: Date.parse("2026-10-12T09:30:00Z"),
      updatedBy: "Tanmay K.",
      versions: [
        {
          version: "v4.0",
          dateLabel: "12 Oct 2026",
          effectiveFrom: "2026-10-12",
          title: "Terms of Services",
          contentHtml: termsHtml,
          updatedBy: "Tanmay K.",
          status: "Live",
        },
        {
          version: "v3.5",
          dateLabel: "15 Jun 2026",
          effectiveFrom: "2026-06-15",
          title: "Terms of Services",
          contentHtml: `<h2>1. Terms summary</h2>
<p>Previous edition covering community eligibility, subscription terms, and moderation guidelines.</p>`,
          updatedBy: "Tanmay K.",
          status: "Live",
        },
      ],
    },
    {
      id: "cnt-refund",
      title: "Refund and cancellation policy",
      slug: "/refund-policy",
      version: "v1.4",
      status: "Live",
      placements: ["Upgrade Plan", "Payment"],
      effectiveFrom: "2026-09-03",
      askReaccept: false,
      isSystemRequired: false,
      contentHtml: `<h2>1. Membership cancellations</h2>
<p>Paid memberships do not auto-renew unless explicitly opted in. You may continue using remaining plan benefits until the expiry date.</p>
<h2>2. Duplicate or failed payments</h2>
<p>If money is deducted for a failed UPI transaction, the bank generally reverses it within 3 to 5 business days. Write to support with your UPI reference if delayed.</p>`,
      lastUpdatedLabel: "3 Sep 2026",
      updatedAtMs: Date.parse("2026-09-03T12:00:00Z"),
      updatedBy: "Finance 1",
      versions: [
        {
          version: "v1.4",
          dateLabel: "3 Sep 2026",
          effectiveFrom: "2026-09-03",
          title: "Refund and cancellation policy",
          contentHtml: `<h2>1. Membership cancellations</h2>
<p>Paid memberships do not auto-renew unless explicitly opted in. You may continue using remaining plan benefits until the expiry date.</p>`,
          updatedBy: "Finance 1",
          status: "Live",
        },
      ],
    },
    {
      id: "cnt-guidelines",
      title: "Community guidelines",
      slug: "/community-guidelines",
      version: "v2.0",
      status: "Live",
      placements: ["Help & Support"],
      effectiveFrom: "2026-08-18",
      askReaccept: false,
      isSystemRequired: false,
      contentHtml: `<h2>1. Be authentic and respectful</h2>
<ul><li>Use clear, recent photographs of the prospective bride or groom.</li><li>Keep first conversations polite and respectful to both families.</li><li>Report suspicious accounts immediately through the Report option.</li></ul>`,
      lastUpdatedLabel: "18 Aug 2026",
      updatedAtMs: Date.parse("2026-08-18T11:00:00Z"),
      updatedBy: "Moderator 1",
      versions: [
        {
          version: "v2.0",
          dateLabel: "18 Aug 2026",
          effectiveFrom: "2026-08-18",
          title: "Community guidelines",
          contentHtml: `<h2>1. Be authentic and respectful</h2><p>Keep interactions polite and report suspicious accounts promptly.</p>`,
          updatedBy: "Moderator 1",
          status: "Live",
        },
      ],
    },
    {
      id: "cnt-safety",
      title: "Safety tips",
      slug: "/safety-tips",
      version: "v1.1",
      status: "Live",
      placements: ["Help & Support", "View Profile"],
      effectiveFrom: "2026-08-02",
      askReaccept: false,
      isSystemRequired: false,
      contentHtml: `<h2>Stay safe while finding a match</h2>
<ol><li>Prefer ID Verified profiles when starting conversations.</li><li>Never transfer money, gifts, or OTPs to anyone you meet online.</li><li>Involve family members and choose public places for initial meetings.</li></ol>`,
      lastUpdatedLabel: "2 Aug 2026",
      updatedAtMs: Date.parse("2026-08-02T14:20:00Z"),
      updatedBy: "Moderator 1",
      versions: [
        {
          version: "v1.1",
          dateLabel: "2 Aug 2026",
          effectiveFrom: "2026-08-02",
          title: "Safety tips",
          contentHtml: `<h2>Stay safe while finding a match</h2><p>Never send money or OTPs to anyone met online, and involve family for initial meetings.</p>`,
          updatedBy: "Moderator 1",
          status: "Live",
        },
      ],
    },
    {
      id: "cnt-faq",
      title: "FAQ",
      slug: "/faq",
      version: "v5.3",
      status: "Live",
      placements: ["Help & Support"],
      effectiveFrom: "2026-11-21",
      askReaccept: false,
      isSystemRequired: false,
      contentHtml: `<h2>How do I get the ID Verified badge?</h2>
<p>Upload a clear photo of your PAN Card inside the Verification tab. Our moderation team reviews submissions within 24 hours.</p>
<h2>How do I hide my photos?</h2>
<p>Open Manage Photo from your profile settings to control who can view each uploaded image.</p>`,
      lastUpdatedLabel: "21 Nov 2026",
      updatedAtMs: Date.parse("2026-11-21T16:10:00Z"),
      updatedBy: "Support Agent 1",
      versions: [
        {
          version: "v5.3",
          dateLabel: "21 Nov 2026",
          effectiveFrom: "2026-11-21",
          title: "FAQ",
          contentHtml: `<h2>How do I get the ID Verified badge?</h2><p>Upload your PAN Card for review within 24 hours.</p>`,
          updatedBy: "Support Agent 1",
          status: "Live",
        },
      ],
    },
    {
      id: "cnt-about",
      title: "About Maratha Saathi",
      slug: "/about",
      version: "v1.0",
      status: "Live",
      placements: ["Splash", "Profile screen"],
      effectiveFrom: "2026-06-14",
      askReaccept: false,
      isSystemRequired: false,
      contentHtml: `<h2>Trusted matchmaking for Marathi families</h2>
<p>Maratha Saathi brings together verified profiles, family-friendly privacy controls, and simple discovery designed for Maharashtra and beyond.</p>`,
      lastUpdatedLabel: "14 Jun 2026",
      updatedAtMs: Date.parse("2026-06-14T10:00:00Z"),
      updatedBy: "Tanmay K.",
      versions: [
        {
          version: "v1.0",
          dateLabel: "14 Jun 2026",
          effectiveFrom: "2026-06-14",
          title: "About Maratha Saathi",
          contentHtml: `<h2>Trusted matchmaking for Marathi families</h2><p>Verified profiles and family-friendly privacy controls.</p>`,
          updatedBy: "Tanmay K.",
          status: "Live",
        },
      ],
    },
    {
      id: "cnt-retention",
      title: "Data retention policy",
      slug: "/data-retention",
      version: "v0.3",
      status: "Draft",
      placements: [],
      effectiveFrom: "2026-11-25",
      askReaccept: false,
      isSystemRequired: false,
      contentHtml: `<h2>Draft retention schedule</h2>
<p>Outline retention windows for inactive accounts, verification copies after approval, and tax invoice records before publishing live.</p>`,
      lastUpdatedLabel: "25 Nov 2026",
      updatedAtMs: Date.parse("2026-11-25T11:30:00Z"),
      updatedBy: "Tanmay K.",
      versions: [
        {
          version: "v0.3",
          dateLabel: "25 Nov 2026",
          effectiveFrom: "2026-11-25",
          title: "Data retention policy",
          contentHtml: `<h2>Draft retention schedule</h2><p>Internal draft pending legal review.</p>`,
          updatedBy: "Tanmay K.",
          status: "Draft",
        },
      ],
    },
  ];
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [pages, setPages] = useState<ContentPageRecord[]>(() =>
    buildInitialPages()
  );

  const createPage = (input: ContentPageInput): ContentPageRecord => {
    const todayIso = input.effectiveFrom || getTodayIso();
    const dateLabel = formatIsoToDisplayDate(todayIso);
    const version = input.status === "Live" ? "v1.0" : "v0.1";
    const snapshot: ContentVersionSnapshot = {
      version,
      dateLabel,
      effectiveFrom: todayIso,
      title: input.title,
      contentHtml: input.contentHtml,
      updatedBy: CURRENT_ADMIN_SHORT,
      status: input.status,
    };

    const created: ContentPageRecord = {
      id: `cnt-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 4)}`,
      title: input.title,
      slug: input.slug,
      version,
      status: input.status,
      placements: [...input.placements],
      effectiveFrom: todayIso,
      askReaccept: input.askReaccept,
      isSystemRequired: false,
      contentHtml: input.contentHtml,
      lastUpdatedLabel: dateLabel,
      updatedAtMs: Date.now(),
      updatedBy: CURRENT_ADMIN_SHORT,
      versions: [snapshot],
    };

    setPages((prev) => [created, ...prev]);
    return created;
  };

  const updatePage = (
    id: string,
    input: ContentPageInput,
    options: { publishNewVersion: boolean }
  ): ContentPageRecord | null => {
    let updatedRecord: ContentPageRecord | null = null;
    const todayIso = input.effectiveFrom || getTodayIso();
    const dateLabel = formatIsoToDisplayDate(todayIso);

    setPages((prev) =>
      prev.map((page) => {
        if (page.id !== id) return page;

        const nextVersion = options.publishNewVersion
          ? bumpVersion(page.version, page.status, input.status)
          : page.version;

        const snapshot: ContentVersionSnapshot = {
          version: nextVersion,
          dateLabel,
          effectiveFrom: todayIso,
          title: input.title,
          contentHtml: input.contentHtml,
          updatedBy: CURRENT_ADMIN_SHORT,
          status: input.status,
        };

        const nextVersions = options.publishNewVersion
          ? [snapshot, ...page.versions]
          : [snapshot, ...page.versions.slice(1)];

        updatedRecord = {
          ...page,
          title: input.title,
          slug: input.slug,
          version: nextVersion,
          status: input.status,
          placements: [...input.placements],
          effectiveFrom: todayIso,
          askReaccept: input.askReaccept,
          contentHtml: input.contentHtml,
          lastUpdatedLabel: dateLabel,
          updatedAtMs: Date.now(),
          updatedBy: CURRENT_ADMIN_SHORT,
          versions: nextVersions,
        };

        return updatedRecord;
      })
    );

    return updatedRecord;
  };

  const deletePage = (id: string) => {
    setPages((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <ContentContext.Provider
      value={{ pages, createPage, updatePage, deletePage }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error("useContent must be used within ContentProvider");
  }
  return ctx;
}