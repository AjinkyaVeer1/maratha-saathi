import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiClient, getApiErrorMessage } from "../api/client";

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
  coverGradient: string;
  tags: string[];
  showInHomeFeed: boolean;
}

interface BlogsContextValue {
  posts: BlogPostRecord[];
  loading: boolean;
  error: string | null;
  refreshPosts: () => Promise<void>;
  createPost: (input: BlogPostInput) => Promise<BlogPostRecord | null>;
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
  });
}

function formatNowEditedLabel(): string {
  const now = new Date();
  const day = now.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const time = now
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
  return `${day}, ${time}`;
}

export function BlogsProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<BlogPostRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<{
        posts?: BlogPostRecord[];
        items?: BlogPostRecord[];
      }>("/admin/blogs");
      setPosts(data.posts ?? data.items ?? []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load blog posts."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPosts();
  }, [refreshPosts]);

  const createPost = async (
    input: BlogPostInput
  ): Promise<BlogPostRecord | null> => {
    setError(null);
    const publishDate =
      input.status === "Draft"
        ? input.publishDate
        : input.publishDate || getBlogTodayIso();
    try {
      const { data } = await apiClient.post<{
        post?: BlogPostRecord;
        id?: string;
      }>("/admin/blogs", { ...input, publishDate });
      const created: BlogPostRecord = data.post ?? {
        ...input,
        id:
          data.id ??
          `blg-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 4)}`,
        publishDate,
        publishDateLabel:
          input.status === "Draft" && !publishDate
            ? "Not set"
            : formatBlogDateDisplay(publishDate),
        views30d: 0,
        lastEditedLabel: formatNowEditedLabel(),
        updatedAtMs: Date.now(),
      };
      setPosts((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not create blog post."));
      return null;
    }
  };

  const updatePost = async (id: string, input: BlogPostInput) => {
    setError(null);
    const prev = posts;
    const publishDate =
      input.status === "Draft"
        ? input.publishDate
        : input.publishDate || getBlogTodayIso();
    setPosts((cur) =>
      cur.map((post) =>
        post.id === id
          ? {
              ...post,
              ...input,
              publishDate,
              publishDateLabel:
                input.status === "Draft" && !publishDate
                  ? "Not set"
                  : formatBlogDateDisplay(publishDate),
              lastEditedLabel: formatNowEditedLabel(),
              updatedAtMs: Date.now(),
            }
          : post
      )
    );
    try {
      await apiClient.patch(`/admin/blogs/${id}`, { ...input, publishDate });
    } catch (err) {
      setPosts(prev);
      setError(getApiErrorMessage(err, "Could not update blog post."));
    }
  };

  const deletePost = async (id: string) => {
    setError(null);
    const prev = posts;
    setPosts((cur) => cur.filter((item) => item.id !== id));
    try {
      await apiClient.delete(`/admin/blogs/${id}`);
    } catch (err) {
      setPosts(prev);
      setError(getApiErrorMessage(err, "Could not delete blog post."));
    }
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
  if (!ctx) throw new Error("useBlogs must be used within BlogsProvider");
  return ctx;
}