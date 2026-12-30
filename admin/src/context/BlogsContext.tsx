import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ADMIN_TOKEN_KEY, apiClient, getApiErrorMessage } from "../api/client";

export type BlogCategory =
  | "Guidance"
  | "Traditions"
  | "Success stories"
  | "Safety"
  | "Wedding planning";

export type BlogStatus = "Published" | "Scheduled" | "Draft";

export interface BlogPostRecord {
  id: string;
  title: string;
  slug: string;
  category: BlogCategory;
  summary: string;
  contentHtml: string;
  metaTitle: string;
  metaDescription: string;
  status: BlogStatus;
  publishDate: string;
  publishTime: string;
  publishDateLabel: string;
  author: string;
  views30d: number;
  lastEditedLabel: string;
  updatedAtMs: number;
  coverImageUrl: string | null;
  coverR2Key: string | null;
  coverGradient: string;
  tags: string[];
  showInHomeFeed: boolean;
}

export interface BlogPostInput {
  title: string;
  slug: string;
  category: BlogCategory;
  summary: string;
  contentHtml: string;
  metaTitle: string;
  metaDescription: string;
  status: BlogStatus;
  publishDate: string;
  publishTime: string;
  author: string;
  coverImageUrl: string | null;
  coverR2Key?: string | null;
  coverGradient: string;
  tags: string[];
  showInHomeFeed: boolean;
}

interface BlogsContextValue {
  posts: BlogPostRecord[];
  loading: boolean;
  error: string | null;
  refreshPosts: () => Promise<void>;
  createPost: (input: BlogPostInput) => Promise<BlogPostRecord>;
  updatePost: (id: string, input: BlogPostInput) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
}

const BlogsContext = createContext<BlogsContextValue | null>(null);

export const BLOG_CATEGORIES: readonly BlogCategory[] = [
  "Guidance",
  "Traditions",
  "Success stories",
  "Safety",
  "Wedding planning",
];

export const BLOG_AUTHORS = [
  "Tanmay K.",
  "Sneha M.",
  "Rahul P.",
  "Poorva P.",
] as const;

export const DEFAULT_COVER_GRADIENTS = [
  "linear-gradient(135deg, #f97316 0%, #7c2d12 100%)",
  "linear-gradient(135deg, #d97706 0%, #78350f 100%)",
  "linear-gradient(135deg, #9a3412 0%, #450a0a 100%)",
  "linear-gradient(135deg, #f59e0b 0%, #b45309 100%)",
] as const;

export function getBlogTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatBlogDateDisplay(isoDate: string): string {
  if (!isoDate) return "Not set";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function mapBackendBlog(raw: Record<string, unknown>): BlogPostRecord {
  const publishAt = String(raw.publish_at ?? "");
  const publishDate = publishAt.slice(0, 10);
  const publishTime = publishAt.slice(11, 16) || "09:00";
  const coverKey = raw.cover_r2_key ? String(raw.cover_r2_key) : null;
  const filename = coverKey ? coverKey.split("/").pop() : null;
  const updatedStr = String(raw.updated_at ?? publishAt);
  const parsedMs = Date.parse(
    updatedStr.includes("T") ? updatedStr : `${updatedStr.replace(" ", "T")}Z`
  );

  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? ""),
    slug: String(raw.slug ?? ""),
    category: (raw.category as BlogCategory) || "Guidance",
    summary: String(raw.summary ?? ""),
    contentHtml: String(raw.content_html ?? ""),
    metaTitle: String(raw.meta_title ?? ""),
    metaDescription: String(raw.meta_description ?? ""),
    status:
      raw.status === "Scheduled" || raw.status === "Draft"
        ? raw.status
        : "Published",
    publishDate,
    publishTime,
    publishDateLabel: publishDate ? formatBlogDateDisplay(publishDate) : "Not set",
    author: String(raw.author ?? "Admin"),
    views30d: Number(raw.views_30d ?? 0) || 0,
    lastEditedLabel: updatedStr,
    updatedAtMs: Number.isNaN(parsedMs) ? Date.now() : parsedMs,
    coverImageUrl: filename ? `/api/public/blog-cover/${filename}` : null,
    coverR2Key: coverKey,
    coverGradient: DEFAULT_COVER_GRADIENTS[0],
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    showInHomeFeed:
      raw.show_in_home_feed === 1 || raw.show_in_home_feed === true,
  };
}

function toBackendPayload(input: BlogPostInput) {
  const publishAt = input.publishDate
    ? `${input.publishDate}T${input.publishTime || "09:00"}:00Z`
    : null;

  return {
    title: input.title.trim(),
    slug: input.slug.trim(),
    category: input.category,
    summary: input.summary.trim() || undefined,
    contentHtml: input.contentHtml,
    metaTitle: input.metaTitle.trim() || undefined,
    metaDescription: input.metaDescription.trim() || undefined,
    status: input.status,
    publishAt,
    author: input.author.trim(),
    coverR2Key: input.coverR2Key ?? null,
    tags: input.tags,
    showInHomeFeed: input.showInHomeFeed,
  };
}

export function BlogsProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<BlogPostRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshPosts = useCallback(async () => {
    if (!localStorage.getItem(ADMIN_TOKEN_KEY)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{ posts: Array<Record<string, unknown>> }>(
        "/admin/blogs"
      );
      setPosts((res.data.posts ?? []).map(mapBackendBlog));
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load blogs."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPosts();
  }, [refreshPosts]);

  const createPost = async (input: BlogPostInput): Promise<BlogPostRecord> => {
    const res = await apiClient.post<{ id: string }>(
      "/admin/blogs",
      toBackendPayload(input)
    );
    await refreshPosts();
    return {
      ...input,
      id: res.data.id,
      coverR2Key: input.coverR2Key ?? null,
      publishDateLabel: input.publishDate
        ? formatBlogDateDisplay(input.publishDate)
        : "Not set",
      views30d: 0,
      lastEditedLabel: "Just now",
      updatedAtMs: Date.now(),
    };
  };

  const updatePost = async (id: string, input: BlogPostInput) => {
    await apiClient.put(`/admin/blogs/${id}`, toBackendPayload(input));
    await refreshPosts();
  };

  const deletePost = async (id: string) => {
    await apiClient.delete(`/admin/blogs/${id}`);
    setPosts((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <BlogsContext.Provider
      value={{
        posts,
        loading,
        error,
        refreshPosts,
        createPost,
        updatePost,
        deletePost,
      }}
    >
      {children}
    </BlogsContext.Provider>
  );
}

export function useBlogs() {
  const ctx = useContext(BlogsContext);
  if (!ctx) {
    throw new Error("useBlogs must be used within BlogsProvider");
  }
  return ctx;
}