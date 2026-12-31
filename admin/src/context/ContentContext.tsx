import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiClient, getApiErrorMessage } from "../api/client";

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
  loading: boolean;
  error: string | null;
  refreshPages: () => Promise<void>;
  createPage: (input: ContentPageInput) => Promise<ContentPageRecord | null>;
  updatePage: (
    id: string,
    input: ContentPageInput,
    options: { publishNewVersion: boolean }
  ) => Promise<ContentPageRecord | null>;
  deletePage: (id: string) => Promise<void>;
}

const ContentContext = createContext<ContentContextValue | null>(null);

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

export function ContentProvider({ children }: { children: ReactNode }) {
  const [pages, setPages] = useState<ContentPageRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshPages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<{
        pages?: ContentPageRecord[];
        items?: ContentPageRecord[];
      }>("/admin/content");
      setPages(data.pages ?? data.items ?? []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load content pages."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPages();
  }, [refreshPages]);

  const createPage = async (
    input: ContentPageInput
  ): Promise<ContentPageRecord | null> => {
    setError(null);
    const todayIso = input.effectiveFrom || getTodayIso();
    const dateLabel = formatIsoToDisplayDate(todayIso);
    const version = input.status === "Live" ? "v1.0" : "v0.1";
    const adminName = localStorage.getItem("ms_admin_name") || "Admin";
    try {
      const { data } = await apiClient.post<{
        page?: ContentPageRecord;
        id?: string;
      }>("/admin/content", { ...input, effectiveFrom: todayIso });
      const created: ContentPageRecord = data.page ?? {
        id:
          data.id ??
          `cnt-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 4)}`,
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
        updatedBy: adminName,
        versions: [
          {
            version,
            dateLabel,
            effectiveFrom: todayIso,
            title: input.title,
            contentHtml: input.contentHtml,
            updatedBy: adminName,
            status: input.status,
          },
        ],
      };
      setPages((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not create content page."));
      return null;
    }
  };

  const updatePage = async (
    id: string,
    input: ContentPageInput,
    options: { publishNewVersion: boolean }
  ): Promise<ContentPageRecord | null> => {
    setError(null);
    const prev = pages;
    const todayIso = input.effectiveFrom || getTodayIso();
    const dateLabel = formatIsoToDisplayDate(todayIso);
    const adminName = localStorage.getItem("ms_admin_name") || "Admin";
    let updatedRecord: ContentPageRecord | null = null;

    setPages((cur) =>
      cur.map((page) => {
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
          updatedBy: adminName,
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
          updatedBy: adminName,
          versions: nextVersions,
        };
        return updatedRecord;
      })
    );

    try {
      await apiClient.patch(`/admin/content/${id}`, {
        ...input,
        effectiveFrom: todayIso,
        publishNewVersion: options.publishNewVersion,
      });
      return updatedRecord;
    } catch (err) {
      setPages(prev);
      setError(getApiErrorMessage(err, "Could not update content page."));
      return null;
    }
  };

  const deletePage = async (id: string) => {
    setError(null);
    const prev = pages;
    setPages((cur) => cur.filter((item) => item.id !== id));
    try {
      await apiClient.delete(`/admin/content/${id}`);
    } catch (err) {
      setPages(prev);
      setError(getApiErrorMessage(err, "Could not delete content page."));
    }
  };

  return (
    <ContentContext.Provider
      value={{
        pages,
        loading,
        error,
        refreshPages,
        createPage,
        updatePage,
        deletePage,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error("useContent must be used within ContentProvider");
  return ctx;
}