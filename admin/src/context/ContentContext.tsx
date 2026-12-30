import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ADMIN_TOKEN_KEY, apiClient, getApiErrorMessage } from "../api/client";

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
  createPage: (input: ContentPageInput) => Promise<ContentPageRecord>;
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
    timeZone: "Asia/Kolkata",
  });
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function mapBackendPage(raw: Record<string, unknown>): ContentPageRecord {
  const status: ContentStatus = raw.status === "Draft" ? "Draft" : "Live";
  const effectiveFrom = String(raw.effective_from ?? "");
  const updatedStr = String(raw.updated_at ?? effectiveFrom);
  const parsedMs = Date.parse(
    updatedStr.includes("T") ? updatedStr : `${updatedStr.replace(" ", "T")}Z`
  );
  const versionsRaw = Array.isArray(raw.versions)
    ? (raw.versions as Array<Record<string, unknown>>)
    : [];

  const versions: ContentVersionSnapshot[] = versionsRaw.map((v) => ({
    version: String(v.version ?? "v1.0"),
    dateLabel: formatIsoToDisplayDate(String(v.date ?? "").slice(0, 10)),
    effectiveFrom,
    title: String(v.title ?? raw.title ?? ""),
    contentHtml: String(v.contentHtml ?? raw.content_html ?? ""),
    updatedBy: String(v.updatedBy ?? "Admin"),
    status: v.status === "Draft" ? "Draft" : "Live",
  }));

  const slug = String(raw.slug ?? "");

  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? ""),
    slug,
    version: String(raw.version ?? "v0.1"),
    status,
    placements: Array.isArray(raw.placements)
      ? (raw.placements as AppPlacement[])
      : [],
    effectiveFrom,
    askReaccept: raw.ask_reaccept === 1 || raw.ask_reaccept === true,
    isSystemRequired:
      slug === "/privacy-policy" || slug === "/terms-of-services",
    contentHtml: String(raw.content_html ?? ""),
    lastUpdatedLabel: effectiveFrom
      ? formatIsoToDisplayDate(effectiveFrom)
      : updatedStr,
    updatedAtMs: Number.isNaN(parsedMs) ? Date.now() : parsedMs,
    updatedBy: String(raw.updated_by ?? "Admin"),
    versions,
  };
}

function toBackendPayload(input: ContentPageInput, publishNewVersion?: boolean) {
  return {
    title: input.title.trim(),
    slug: input.slug.trim(),
    status: input.status,
    placements: input.placements,
    effectiveFrom: input.effectiveFrom || undefined,
    askReaccept: input.askReaccept,
    contentHtml: input.contentHtml,
    ...(publishNewVersion !== undefined ? { publishNewVersion } : {}),
  };
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [pages, setPages] = useState<ContentPageRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPages = useCallback(async (): Promise<ContentPageRecord[]> => {
    if (!localStorage.getItem(ADMIN_TOKEN_KEY)) return [];
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{ pages: Array<Record<string, unknown>> }>(
        "/admin/content"
      );
      const mapped = (res.data.pages ?? []).map(mapBackendPage);
      setPages(mapped);
      return mapped;
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load content pages."));
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshPages = useCallback(async () => {
    await fetchPages();
  }, [fetchPages]);

  useEffect(() => {
    void refreshPages();
  }, [refreshPages]);

  const createPage = async (
    input: ContentPageInput
  ): Promise<ContentPageRecord> => {
    const res = await apiClient.post<{ id: string; version: string }>(
      "/admin/content",
      toBackendPayload(input)
    );
    const nextPages = await fetchPages();
    const todayIso = input.effectiveFrom || getTodayIso();
    return (
      nextPages.find((p) => p.id === res.data.id) ?? {
        ...input,
        id: res.data.id,
        version: res.data.version,
        isSystemRequired:
          input.slug === "/privacy-policy" ||
          input.slug === "/terms-of-services",
        lastUpdatedLabel: formatIsoToDisplayDate(todayIso),
        updatedAtMs: Date.now(),
        updatedBy: "Admin",
        versions: [],
      }
    );
  };

  const updatePage = async (
    id: string,
    input: ContentPageInput,
    options: { publishNewVersion: boolean }
  ): Promise<ContentPageRecord | null> => {
    await apiClient.put(
      `/admin/content/${id}`,
      toBackendPayload(input, options.publishNewVersion)
    );
    const nextPages = await fetchPages();
    return nextPages.find((p) => p.id === id) ?? null;
  };

  const deletePage = async (id: string): Promise<void> => {
    await apiClient.delete(`/admin/content/${id}`);
    setPages((prev) => prev.filter((item) => item.id !== id));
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
  if (!ctx) {
    throw new Error("useContent must be used within ContentProvider");
  }
  return ctx;
}