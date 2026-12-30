import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiClient, getApiErrorMessage } from "../api/client";
import {
  BLOG_AUTHORS,
  BLOG_CATEGORIES,
  type BlogCategory,
  type BlogPostRecord,
  type BlogStatus,
  DEFAULT_COVER_GRADIENTS,
  formatBlogDateDisplay,
  getBlogTodayIso,
  useBlogs,
} from "../context/BlogsContext";
import "../styles/blogs.css";

type StatusTabKey = "All" | BlogStatus;
type DropdownKey = "category" | "author";

const ALLOWED_TAGS = new Set([
  "H2",
  "H3",
  "P",
  "BR",
  "B",
  "STRONG",
  "I",
  "EM",
  "U",
  "UL",
  "OL",
  "LI",
  "BLOCKQUOTE",
  "A",
  "IMG",
  "DIV",
]);

const MAX_COVER_BYTES = 1024 * 1024;

function sanitizeBlogHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, "text/html");

  const cleanNode = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent ?? "");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;

    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();
    if (tag === "SCRIPT" || tag === "STYLE") return null;

    if (!ALLOWED_TAGS.has(tag)) {
      const fragment = document.createDocumentFragment();
      el.childNodes.forEach((child) => {
        const cleaned = cleanNode(child);
        if (cleaned) fragment.appendChild(cleaned);
      });
      return fragment;
    }

    const cleanEl = document.createElement(tag.toLowerCase());
    if (tag === "A") {
      const href = (el.getAttribute("href") ?? "").trim();
      if (/^(https?:|mailto:|\/)/i.test(href)) {
        cleanEl.setAttribute("href", href);
        cleanEl.setAttribute("target", "_blank");
        cleanEl.setAttribute("rel", "noopener noreferrer");
      }
    } else if (tag === "IMG") {
      const src = (el.getAttribute("src") ?? "").trim();
      if (/^(https?:|\/|data:image\/(png|jpeg|webp);base64,)/i.test(src)) {
        cleanEl.setAttribute("src", src);
        const alt = el.getAttribute("alt") ?? "";
        cleanEl.setAttribute("alt", alt);
      } else {
        return null;
      }
    }

    el.childNodes.forEach((child) => {
      const cleaned = cleanNode(child);
      if (cleaned) cleanEl.appendChild(cleaned);
    });
    return cleanEl;
  };

  const container = document.createElement("div");
  parsed.body.childNodes.forEach((child) => {
    const cleaned = cleanNode(child);
    if (cleaned) container.appendChild(cleaned);
  });
  return container.innerHTML;
}

function slugifyBlogTitle(title: string): string {
  const cleaned = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return cleaned ? `/blog/${cleaned}` : "";
}

function normalizeBlogSlug(raw: string): string {
  const trimmed = raw
    .trim()
    .toLowerCase()
    .replace(/^\/+/, "")
    .replace(/^blog\/+/, "");
  const cleaned = trimmed.replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
  return cleaned ? `/blog/${cleaned}` : "";
}

function formatCompactViews(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return count.toLocaleString("en-IN");
}

function getStatusBadgeClass(status: BlogStatus): string {
  if (status === "Published") return "blg-badge blg-badge-green";
  if (status === "Scheduled") return "blg-badge blg-badge-amber";
  return "blg-badge blg-badge-gray";
}

function buildPagination(
  current: number,
  total: number
): Array<number | "..."> {
  if (total <= 6) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  if (current <= 3) return [1, 2, 3, 4, "...", total];
  if (current >= total - 2) {
    return [1, "...", total - 3, total - 2, total - 1, total];
  }
  return [1, "...", current - 1, current, current + 1, "...", total];
}

interface FilterDropdownProps {
  label: string;
  value: string;
  options: readonly string[];
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (nextValue: string) => void;
}

function FilterDropdown({
  label,
  value,
  options,
  isOpen,
  onToggle,
  onSelect,
}: FilterDropdownProps) {
  return (
    <div className="blg-dropdown">
      <button
        type="button"
        className={`blg-dropdown-trigger${isOpen ? " open" : ""}${
          value !== "All" ? " selected" : ""
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <span>
          {label}: {value}
        </span>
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
          {isOpen ? (
            <path d="M18 15l-6-6-6 6" />
          ) : (
            <path d="M6 9l6 6 6-6" />
          )}
        </svg>
      </button>

      {isOpen ? (
        <div className="blg-dropdown-menu" role="listbox" aria-label={label}>
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={value === option}
              className={`blg-dropdown-option${
                value === option ? " active" : ""
              }`}
              onClick={() => onSelect(option)}
            >
              {option}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

interface DeleteModalProps {
  title: string;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

function DeleteModal({
  title,
  submitting,
  onCancel,
  onConfirm,
}: DeleteModalProps) {
  return (
    <div className="blg-modal-backdrop" onClick={onCancel}>
      <div className="blg-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="blg-modal-title">Delete blog post?</h3>
        <p className="blg-modal-text">
          <strong>{title}</strong> will be removed from the app and website.
          This cannot be undone.
        </p>
        <div className="blg-modal-actions">
          <button
            type="button"
            className="blg-btn-outline"
            disabled={submitting}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="blg-btn-danger-solid"
            disabled={submitting}
            onClick={onConfirm}
          >
            {submitting ? "Deleting..." : "Delete post"}
          </button>
        </div>
      </div>
    </div>
  );
}

interface BlogEditorProps {
  existing?: BlogPostRecord;
  initialReadOnly: boolean;
  onToast: (message: string) => void;
}

function BlogEditor({ existing, initialReadOnly, onToast }: BlogEditorProps) {
  const navigate = useNavigate();
  const { posts, createPost, updatePost, deletePost } = useBlogs();

  const editorRef = useRef<HTMLDivElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [readOnly, setReadOnly] = useState(existing ? initialReadOnly : false);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [slug, setSlug] = useState(existing?.slug ?? "");
  const [slugManual, setSlugManual] = useState(Boolean(existing));
  const [category, setCategory] = useState<BlogCategory>(
    existing?.category ?? "Guidance"
  );
  const [summary, setSummary] = useState(existing?.summary ?? "");
  const [contentHtml, setContentHtml] = useState(
    existing?.contentHtml ??
      "<h2>Introduction</h2><p>Write your article here...</p>"
  );
  const [metaTitle, setMetaTitle] = useState(existing?.metaTitle ?? "");
  const [metaTitleManual, setMetaTitleManual] = useState(Boolean(existing));
  const [metaDescription, setMetaDescription] = useState(
    existing?.metaDescription ?? ""
  );
  const [status, setStatus] = useState<BlogStatus>(existing?.status ?? "Draft");
  const [publishDate, setPublishDate] = useState(
    existing?.publishDate ?? getBlogTodayIso()
  );
  const [publishTime, setPublishTime] = useState(
    existing?.publishTime ?? "09:00"
  );
  const [author, setAuthor] = useState<string>(
    existing?.author ?? BLOG_AUTHORS[0]
  );
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(
    existing?.coverImageUrl ?? null
  );
  const [coverR2Key, setCoverR2Key] = useState<string | null>(
    existing?.coverR2Key ?? null
  );
  const [coverGradient] = useState<string>(
    existing?.coverGradient ??
      DEFAULT_COVER_GRADIENTS[posts.length % DEFAULT_COVER_GRADIENTS.length]
  );
  const [tags, setTags] = useState<string[]>(existing ? [...existing.tags] : []);
  const [tagInputOpen, setTagInputOpen] = useState(false);
  const [newTag, setNewTag] = useState("");
  const [showInHomeFeed, setShowInHomeFeed] = useState(
    existing?.showInHomeFeed ?? false
  );

  const [inlineTool, setInlineTool] = useState<"link" | "image" | null>(null);
  const [inlineUrl, setInlineUrl] = useState("https://");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (!readOnly && editorRef.current) {
      editorRef.current.innerHTML = sanitizeBlogHtml(contentHtml);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly]);

  const sanitizedReadHtml = useMemo(
    () => sanitizeBlogHtml(contentHtml),
    [contentHtml]
  );

  const runFormat = (command: string, value?: string) => {
    if (readOnly) return;
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setContentHtml(editorRef.current.innerHTML);
    }
  };

  const openInlineTool = (tool: "link" | "image") => {
    if (readOnly) return;
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    } else {
      savedRangeRef.current = null;
    }
    setInlineUrl("https://");
    setInlineTool(tool);
  };

  const applyInlineTool = () => {
    const trimmed = inlineUrl.trim();
    if (!/^(https?:|mailto:|\/)/i.test(trimmed)) {
      setError("Enter a valid URL starting with https:// or /.");
      return;
    }

    editorRef.current?.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }

    if (inlineTool === "link") {
      document.execCommand("createLink", false, trimmed);
    } else if (inlineTool === "image") {
      document.execCommand("insertImage", false, trimmed);
    }

    if (editorRef.current) {
      setContentHtml(editorRef.current.innerHTML);
    }
    setInlineTool(null);
    setError(null);
  };

  const handleCoverUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Cover image must be JPG, PNG, or WebP.");
      return;
    }
    if (file.size > MAX_COVER_BYTES) {
      setError("Cover image must be under 1 MB.");
      return;
    }

    setUploadingCover(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiClient.post<{ key: string; url: string }>(
        "/media/blog-cover",
        formData
      );
      setCoverR2Key(res.data.key);
      setCoverImageUrl(res.data.url);
      onToast("Cover image uploaded");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to upload cover image."));
    } finally {
      setUploadingCover(false);
    }
  };

  const handleAddTag = () => {
    const cleaned = newTag.trim().toLowerCase();
    if (!cleaned) return;
    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setNewTag("");
    setTagInputOpen(false);
  };

  const handleSave = async (overrideStatus?: BlogStatus) => {
    const nextTitle = title.trim();
    const nextSlug = normalizeBlogSlug(slug || slugifyBlogTitle(nextTitle));
    const currentHtml =
      !readOnly && editorRef.current
        ? editorRef.current.innerHTML
        : contentHtml;
    const cleanHtml = sanitizeBlogHtml(currentHtml);
    const nextStatus: BlogStatus = overrideStatus ?? status;

    if (!nextTitle) {
      setError("Please enter a blog post title.");
      return;
    }
    if (!nextSlug) {
      setError("Please enter a valid URL slug (e.g. /blog/my-post).");
      return;
    }

    const duplicate = posts.some(
      (item) => item.slug === nextSlug && item.id !== existing?.id
    );
    if (duplicate) {
      setError(`Another post already uses the slug ${nextSlug}.`);
      return;
    }

    if (nextStatus === "Scheduled" && !publishDate) {
      setError("Select a publish date for a scheduled post.");
      return;
    }

    const payload = {
      title: nextTitle,
      slug: nextSlug,
      category,
      summary: summary.trim(),
      contentHtml: cleanHtml,
      metaTitle: (metaTitle.trim() || `${nextTitle} | Maratha Saathi`).slice(
        0,
        60
      ),
      metaDescription: (metaDescription.trim() || summary.trim()).slice(0, 160),
      status: nextStatus,
      publishDate:
        nextStatus === "Draft"
          ? publishDate
          : publishDate || getBlogTodayIso(),
      publishTime,
      author,
      coverImageUrl,
      coverR2Key,
      coverGradient,
      tags,
      showInHomeFeed,
    };

    setSaving(true);
    setError(null);
    try {
      if (existing) {
        await updatePost(existing.id, payload);
        onToast(
          nextStatus === "Draft" ? "Draft saved" : `Post updated (${nextStatus})`
        );
      } else {
        const created = await createPost(payload);
        onToast(
          created.status === "Draft"
            ? "Blog draft created"
            : `Blog post saved as ${created.status}`
        );
      }
      navigate("/blogs");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to save blog post."));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!existing) return;
    setSaving(true);
    try {
      await deletePost(existing.id);
      setDeleteOpen(false);
      onToast("Blog post deleted");
      navigate("/blogs");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete blog post."));
      setDeleteOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const primaryLabel = existing
    ? "Update post"
    : status === "Scheduled"
      ? "Schedule post"
      : "Publish post";

  return (
    <div className="blg-wrap">
      <button
        type="button"
        className="blg-back-btn"
        onClick={() => navigate("/blogs")}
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
        <span>Blogs / {existing ? existing.title : "New blog post"}</span>
      </button>

      <div className="blg-editor-header">
        <div className="blg-editor-title-wrap">
          <h2 className="blg-editor-title">
            {title.trim() || "Untitled blog post"}
          </h2>
          <span className={getStatusBadgeClass(status)}>{status}</span>
        </div>

        <div className="blg-editor-actions">
          {existing ? (
            <div className="blg-segmented" role="group" aria-label="View mode">
              <button
                type="button"
                className={`blg-seg-btn${readOnly ? " active" : ""}`}
                onClick={() => {
                  if (!readOnly && editorRef.current) {
                    setContentHtml(editorRef.current.innerHTML);
                  }
                  setReadOnly(true);
                }}
              >
                Read
              </button>
              <button
                type="button"
                className={`blg-seg-btn${!readOnly ? " active" : ""}`}
                onClick={() => setReadOnly(false)}
              >
                Edit
              </button>
            </div>
          ) : null}

          {existing ? (
            <button
              type="button"
              className="blg-btn-outline danger"
              disabled={saving}
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </button>
          ) : null}

          {!readOnly ? (
            <>
              <button
                type="button"
                className="blg-btn-outline"
                disabled={saving}
                onClick={() => void handleSave("Draft")}
              >
                Save draft
              </button>
              <button
                type="button"
                className="blg-btn-primary"
                disabled={saving}
                onClick={() =>
                  void handleSave(status === "Draft" ? "Published" : status)
                }
              >
                {saving ? "Saving..." : primaryLabel}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {error ? <p className="blg-error-text">{error}</p> : null}

      <div className="blg-editor-grid">
        <div className="blg-editor-main">
          <div className="blg-card">
            <div className="blg-field">
              <label htmlFor="blg-title" className="blg-label">
                Title
              </label>
              <input
                id="blg-title"
                type="text"
                className="blg-input"
                placeholder="e.g. 10 questions to ask before a first meeting"
                disabled={readOnly}
                value={title}
                onChange={(e) => {
                  const val = e.target.value;
                  setTitle(val);
                  if (!slugManual) setSlug(slugifyBlogTitle(val));
                  if (!metaTitleManual) {
                    setMetaTitle(
                      val ? `${val} | Maratha Saathi`.slice(0, 60) : ""
                    );
                  }
                  setError(null);
                }}
              />
            </div>

            <div className="blg-two-col">
              <div className="blg-field">
                <label htmlFor="blg-slug" className="blg-label">
                  URL slug
                </label>
                <input
                  id="blg-slug"
                  type="text"
                  className="blg-input"
                  placeholder="/blog/first-meeting-questions"
                  disabled={readOnly}
                  value={slug}
                  onChange={(e) => {
                    setSlugManual(true);
                    setSlug(e.target.value);
                    setError(null);
                  }}
                />
              </div>

              <div className="blg-field">
                <label htmlFor="blg-category" className="blg-label">
                  Category
                </label>
                <select
                  id="blg-category"
                  className="blg-select"
                  disabled={readOnly}
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BlogCategory)}
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="blg-field">
              <label htmlFor="blg-summary" className="blg-label">
                Short summary
              </label>
              <textarea
                id="blg-summary"
                maxLength={160}
                className="blg-textarea"
                placeholder="Write a brief overview shown on the blog list and search results..."
                disabled={readOnly}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
              <span className="blg-hint">
                Shown on the blog list and in search results. {summary.length} /
                160 characters max.
              </span>
            </div>

            <div className="blg-field">
              <span className="blg-label">Article</span>
              {readOnly ? (
                <div
                  className="blg-read-surface blg-prose"
                  dangerouslySetInnerHTML={{ __html: sanitizedReadHtml }}
                />
              ) : (
                <div className="blg-rte-box">
                  <div
                    className="blg-rte-toolbar"
                    role="toolbar"
                    aria-label="Article formatting"
                  >
                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Bold"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("bold");
                      }}
                    >
                      B
                    </button>
                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Italic"
                      style={{ fontStyle: "italic" }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("italic");
                      }}
                    >
                      I
                    </button>
                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Underline"
                      style={{ textDecoration: "underline" }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("underline");
                      }}
                    >
                      U
                    </button>

                    <span className="blg-rte-sep" aria-hidden="true" />

                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Heading 2"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("formatBlock", "H2");
                      }}
                    >
                      H2
                    </button>
                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Heading 3"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("formatBlock", "H3");
                      }}
                    >
                      H3
                    </button>

                    <span className="blg-rte-sep" aria-hidden="true" />

                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Bullet list"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("insertUnorderedList");
                      }}
                    >
                      &bull; List
                    </button>
                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Numbered list"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("insertOrderedList");
                      }}
                    >
                      1. List
                    </button>
                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Quote"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("formatBlock", "BLOCKQUOTE");
                      }}
                    >
                      &ldquo;
                    </button>

                    <span className="blg-rte-sep" aria-hidden="true" />

                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Insert link"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        openInlineTool("link");
                      }}
                    >
                      Link
                    </button>
                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Insert image URL"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        openInlineTool("image");
                      }}
                    >
                      Image
                    </button>
                    <button
                      type="button"
                      className="blg-rte-btn"
                      title="Undo"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("undo");
                      }}
                    >
                      Undo
                    </button>
                  </div>

                  {inlineTool ? (
                    <div className="blg-inline-bar">
                      <input
                        type="url"
                        className="blg-inline-input"
                        placeholder={
                          inlineTool === "link"
                            ? "https://marathasaathi.com"
                            : "https://example.com/photo.jpg"
                        }
                        value={inlineUrl}
                        onChange={(e) => setInlineUrl(e.target.value)}
                      />
                      <button
                        type="button"
                        className="blg-btn-primary"
                        style={{ height: 32, padding: "0 12px", fontSize: 12 }}
                        onClick={applyInlineTool}
                      >
                        Insert
                      </button>
                      <button
                        type="button"
                        className="blg-btn-outline"
                        style={{ height: 32, padding: "0 10px", fontSize: 12 }}
                        onClick={() => setInlineTool(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : null}

                  <div
                    ref={editorRef}
                    className="blg-rte-surface blg-prose"
                    contentEditable
                    suppressContentEditableWarning
                    aria-label="Blog article editor"
                    onInput={() => {
                      if (editorRef.current) {
                        setContentHtml(editorRef.current.innerHTML);
                      }
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="blg-card">
            <h3 className="blg-section-title">Search and sharing (SEO)</h3>

            <div className="blg-field">
              <label htmlFor="blg-meta-title" className="blg-label">
                Meta title
              </label>
              <input
                id="blg-meta-title"
                type="text"
                maxLength={60}
                className="blg-input"
                placeholder="Post title | Maratha Saathi"
                disabled={readOnly}
                value={metaTitle}
                onChange={(e) => {
                  setMetaTitleManual(true);
                  setMetaTitle(e.target.value);
                }}
              />
              <span className="blg-hint">{metaTitle.length} / 60 characters</span>
            </div>

            <div className="blg-field">
              <label htmlFor="blg-meta-desc" className="blg-label">
                Meta description
              </label>
              <textarea
                id="blg-meta-desc"
                maxLength={160}
                className="blg-textarea"
                placeholder="Concise summary for search engines and link previews..."
                disabled={readOnly}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
              />
              <span className="blg-hint">
                {metaDescription.length} / 160 characters
              </span>
            </div>
          </div>
        </div>

        <div className="blg-editor-side">
          <div className="blg-card">
            <h3 className="blg-section-title">Publish</h3>

            <div className="blg-field">
              <label htmlFor="blg-status" className="blg-label">
                Status
              </label>
              <select
                id="blg-status"
                className="blg-select"
                disabled={readOnly}
                value={status}
                onChange={(e) => setStatus(e.target.value as BlogStatus)}
              >
                <option value="Published">Published</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Draft">Draft</option>
              </select>
            </div>

            <div className="blg-two-col">
              <div className="blg-field">
                <label htmlFor="blg-pub-date" className="blg-label">
                  Publish date
                </label>
                <input
                  id="blg-pub-date"
                  type="date"
                  className="blg-input"
                  disabled={readOnly}
                  value={publishDate}
                  onChange={(e) => setPublishDate(e.target.value)}
                />
              </div>

              <div className="blg-field">
                <label htmlFor="blg-pub-time" className="blg-label">
                  Time
                </label>
                <input
                  id="blg-pub-time"
                  type="time"
                  className="blg-input"
                  disabled={readOnly}
                  value={publishTime}
                  onChange={(e) => setPublishTime(e.target.value)}
                />
              </div>
            </div>

            <div className="blg-field">
              <label htmlFor="blg-author" className="blg-label">
                Author
              </label>
              <select
                id="blg-author"
                className="blg-select"
                disabled={readOnly}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              >
                {BLOG_AUTHORS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="blg-detail-list">
              <div className="blg-detail-row">
                <span className="blg-detail-label">Views, 30 days</span>
                <span className="blg-detail-value">
                  {(existing?.views30d ?? 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="blg-detail-row">
                <span className="blg-detail-label">Last edited</span>
                <span className="blg-detail-value">
                  {existing?.lastEditedLabel ?? "Not saved yet"}
                </span>
              </div>
            </div>
          </div>

          <div className="blg-card">
            <h3 className="blg-section-title">Cover image</h3>
            <div
              className="blg-cover-preview"
              style={
                coverImageUrl ? undefined : { background: coverGradient }
              }
            >
              {coverImageUrl ? (
                <img src={coverImageUrl} alt="Post cover preview" />
              ) : null}
            </div>

            {!readOnly ? (
              <>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="blg-hidden-file"
                  onChange={(e) => void handleCoverUpload(e)}
                />
                <div className="blg-cover-actions">
                  <button
                    type="button"
                    className="blg-btn-outline"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                  >
                    {uploadingCover
                      ? "Uploading..."
                      : coverImageUrl
                        ? "Replace"
                        : "Upload"}
                  </button>
                  {coverImageUrl ? (
                    <button
                      type="button"
                      className="blg-btn-outline danger"
                      disabled={uploadingCover}
                      onClick={() => {
                        setCoverImageUrl(null);
                        setCoverR2Key(null);
                      }}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </>
            ) : null}

            <span className="blg-hint">
              1200 x 630 px, JPG, PNG, or WebP, under 1 MB
            </span>
          </div>

          <div className="blg-card">
            <h3 className="blg-section-title">Tags</h3>

            <div className="blg-tags-wrap">
              {tags.length > 0 ? (
                tags.map((tag) => (
                  <span key={tag} className="blg-tag-chip">
                    <span>{tag}</span>
                    {!readOnly ? (
                      <button
                        type="button"
                        className="blg-tag-remove"
                        aria-label={`Remove ${tag}`}
                        onClick={() =>
                          setTags((prev) => prev.filter((item) => item !== tag))
                        }
                      >
                        &times;
                      </button>
                    ) : null}
                  </span>
                ))
              ) : (
                <span className="blg-hint">No tags added yet.</span>
              )}
            </div>

            {!readOnly ? (
              tagInputOpen ? (
                <div className="blg-tag-add-row">
                  <input
                    type="text"
                    className="blg-inline-input"
                    placeholder="Type tag name..."
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="blg-btn-primary"
                    style={{ height: 32, padding: "0 12px", fontSize: 12 }}
                    onClick={handleAddTag}
                  >
                    Add
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="blg-btn-outline"
                  style={{
                    height: 30,
                    padding: "0 11px",
                    fontSize: 11.5,
                    marginBottom: 12,
                  }}
                  onClick={() => setTagInputOpen(true)}
                >
                  + Add tag
                </button>
              )
            ) : null}

            <button
              type="button"
              disabled={readOnly}
              className={`blg-check-chip${showInHomeFeed ? " checked" : ""}`}
              onClick={() => setShowInHomeFeed((prev) => !prev)}
            >
              <span className="blg-check-box" aria-hidden="true">
                {showInHomeFeed ? "✓" : ""}
              </span>
              <span>Show in the app Home feed</span>
            </button>
          </div>

          {existing ? (
            <div className="blg-card blg-danger-card">
              <h3 className="blg-danger-title">Delete post</h3>
              <p className="blg-danger-text">
                Takes the post off the app and the website. This cannot be
                undone.
              </p>
              <button
                type="button"
                className="blg-btn-outline danger"
                disabled={saving}
                onClick={() => setDeleteOpen(true)}
              >
                Delete post
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {deleteOpen && existing ? (
        <DeleteModal
          title={existing.title}
          submitting={saving}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => void handleConfirmDelete()}
        />
      ) : null}
    </div>
  );
}

interface BlogsProps {
  mode?: "list" | "new" | "detail";
}

export function Blogs({ mode = "list" }: BlogsProps) {
  const { postId } = useParams<{ postId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { posts, loading, error, deletePost } = useBlogs();

  const controlsRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [authorFilter, setAuthorFilter] = useState<string>("All");
  const [activeTab, setActiveTab] = useState<StatusTabKey>("All");
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);
  const [pendingDelete, setPendingDelete] = useState<BlogPostRecord | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        controlsRef.current &&
        !controlsRef.current.contains(event.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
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
    const currentMonthPrefix = getBlogTodayIso().slice(0, 7);
    let published = 0;
    let publishedThisMonth = 0;
    let scheduled = 0;
    let drafts = 0;
    let totalViews = 0;
    let nextScheduledDate = "";

    posts.forEach((post) => {
      totalViews += post.views30d;
      if (post.status === "Published") {
        published += 1;
        if (post.publishDate.startsWith(currentMonthPrefix)) {
          publishedThisMonth += 1;
        }
      } else if (post.status === "Scheduled") {
        scheduled += 1;
        if (
          post.publishDate &&
          (!nextScheduledDate || post.publishDate < nextScheduledDate)
        ) {
          nextScheduledDate = post.publishDate;
        }
      } else {
        drafts += 1;
      }
    });

    return {
      All: posts.length,
      Published: published,
      Scheduled: scheduled,
      Draft: drafts,
      publishedThisMonth,
      totalViews,
      nextScheduledLabel: nextScheduledDate
        ? `Goes live ${formatBlogDateDisplay(nextScheduledDate)}`
        : "None scheduled",
    };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (activeTab !== "All" && post.status !== activeTab) return false;
      if (categoryFilter !== "All" && post.category !== categoryFilter) {
        return false;
      }
      if (authorFilter !== "All" && post.author !== authorFilter) return false;
      if (query) {
        const match =
          post.title.toLowerCase().includes(query) ||
          post.slug.toLowerCase().includes(query) ||
          post.tags.some((tag) => tag.toLowerCase().includes(query));
        if (!match) return false;
      }
      return true;
    });
  }, [posts, activeTab, categoryFilter, authorFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredPosts.slice(start, start + pageSize);
  }, [filteredPosts, safePage, pageSize]);

  if (mode === "new") {
    return (
      <>
        <BlogEditor
          key="new-blog-post"
          initialReadOnly={false}
          onToast={setToast}
        />
        {toast ? <div className="blg-toast">{toast}</div> : null}
      </>
    );
  }

  if (mode === "detail" || postId) {
    const selected = posts.find((item) => item.id === postId);
    if (!selected) {
      return (
        <div className="blg-wrap">
          <button
            type="button"
            className="blg-back-btn"
            onClick={() => navigate("/blogs")}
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
            <span>Blogs</span>
          </button>
          <div className="blg-card">
            {loading ? "Loading blog post..." : "Blog post not found."}
          </div>
        </div>
      );
    }

    const startReadOnly = searchParams.get("view") === "read";
    return (
      <>
        <BlogEditor
          key={`${selected.id}-${startReadOnly ? "read" : "edit"}`}
          existing={selected}
          initialReadOnly={startReadOnly}
          onToast={setToast}
        />
        {toast ? <div className="blg-toast">{toast}</div> : null}
      </>
    );
  }

  const startIndex =
    filteredPosts.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, filteredPosts.length);

  const tabItems: ReadonlyArray<{ key: StatusTabKey; label: string }> = [
    { key: "All", label: `All ${counts.All}` },
    { key: "Published", label: `Published ${counts.Published}` },
    { key: "Scheduled", label: `Scheduled ${counts.Scheduled}` },
    { key: "Draft", label: `Draft ${counts.Draft}` },
  ];

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deletePost(pendingDelete.id);
      setToast("Blog post deleted");
      setPendingDelete(null);
    } catch (err) {
      setToast(getApiErrorMessage(err, "Failed to delete blog post."));
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="blg-wrap">
      <div className="blg-page-head">
        <p className="blg-page-subtitle">
          Articles and success stories shown to members and on the public
          website.
        </p>
        {error ? <span className="blg-error-text">{error}</span> : null}
      </div>

      <div className="blg-kpi-grid">
        <div className="blg-kpi-card">
          <span className="blg-kpi-label">Published posts</span>
          <span className="blg-kpi-value">{counts.Published}</span>
          <span className="blg-kpi-sub">
            {counts.publishedThisMonth} this month
          </span>
        </div>
        <div className="blg-kpi-card">
          <span className="blg-kpi-label">Views, last 30 days</span>
          <span className="blg-kpi-value">
            {formatCompactViews(counts.totalViews)}
          </span>
          <span className="blg-kpi-sub positive">Across published posts</span>
        </div>
        <div className="blg-kpi-card">
          <span className="blg-kpi-label">Drafts</span>
          <span className="blg-kpi-value">{counts.Draft}</span>
          <span className="blg-kpi-sub">Ready to finish &amp; publish</span>
        </div>
        <div className="blg-kpi-card">
          <span className="blg-kpi-label">Scheduled</span>
          <span className="blg-kpi-value">{counts.Scheduled}</span>
          <span className="blg-kpi-sub">{counts.nextScheduledLabel}</span>
        </div>
      </div>

      <div className="blg-card blg-toolbar-card">
        <div className="blg-toolbar-top">
          <button
            type="button"
            className="blg-btn-create"
            onClick={() => navigate("/blogs/new")}
          >
            + Create blog post
          </button>

          <div className="blg-controls-right" ref={controlsRef}>
            <form
              className="blg-search-form"
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
              }}
            >
              <input
                type="text"
                className="blg-search-input"
                placeholder="Search title or tag"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                aria-label="Search blog posts"
              />
              <button
                type="submit"
                className="blg-search-btn"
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

            <FilterDropdown
              label="Category"
              value={categoryFilter}
              options={["All", ...BLOG_CATEGORIES]}
              isOpen={openDropdown === "category"}
              onToggle={() =>
                setOpenDropdown((prev) =>
                  prev === "category" ? null : "category"
                )
              }
              onSelect={(val) => {
                setCategoryFilter(val);
                setOpenDropdown(null);
                setPage(1);
              }}
            />

            <FilterDropdown
              label="Author"
              value={authorFilter}
              options={["All", ...BLOG_AUTHORS]}
              isOpen={openDropdown === "author"}
              onToggle={() =>
                setOpenDropdown((prev) => (prev === "author" ? null : "author"))
              }
              onSelect={(val) => {
                setAuthorFilter(val);
                setOpenDropdown(null);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="blg-tabs-row" role="tablist" aria-label="Blog status">
          {tabItems.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`blg-tab-pill${activeTab === tab.key ? " active" : ""}`}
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

      <div className="blg-table-card">
        <div className="blg-table-scroll">
          <table className="blg-table">
            <thead>
              <tr>
                <th>Post</th>
                <th>Category</th>
                <th>Author</th>
                <th>Status</th>
                <th>Publish date</th>
                <th>Views</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length > 0 ? (
                pagedRows.map((post) => (
                  <tr key={post.id}>
                    <td>
                      <div className="blg-post-cell">
                        <div
                          className="blg-thumb"
                          style={
                            post.coverImageUrl
                              ? undefined
                              : { background: post.coverGradient }
                          }
                        >
                          {post.coverImageUrl ? (
                            <img src={post.coverImageUrl} alt="" />
                          ) : null}
                        </div>
                        <div className="blg-post-meta">
                          <span className="blg-row-title" title={post.title}>
                            {post.title}
                          </span>
                          <span className="blg-row-slug" title={post.slug}>
                            {post.slug}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{post.category}</td>
                    <td>{post.author}</td>
                    <td>
                      <span className={getStatusBadgeClass(post.status)}>
                        {post.status}
                      </span>
                    </td>
                    <td>{post.publishDateLabel}</td>
                    <td>
                      {post.views30d > 0
                        ? post.views30d.toLocaleString("en-IN")
                        : "-"}
                    </td>
                    <td>
                      <div className="blg-actions-cell">
                        <button
                          type="button"
                          className="blg-action-btn"
                          onClick={() => navigate(`/blogs/${post.id}?view=read`)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="blg-action-btn"
                          onClick={() => navigate(`/blogs/${post.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="blg-action-btn danger"
                          onClick={() => setPendingDelete(post)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="blg-empty-row">
                    {loading
                      ? "Loading blog posts..."
                      : "No blog posts match your search or selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredPosts.length > 0 ? (
        <div className="blg-pagination">
          <span className="blg-page-summary">
            Showing {startIndex} to {endIndex} of {filteredPosts.length}
          </span>
          <div className="blg-page-right">
            <label className="blg-rows-label">
              <span>Rows per page:</span>
              <select
                className="blg-rows-select"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={6}>6</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </label>

            <div className="blg-page-controls">
              <button
                type="button"
                className="blg-page-btn"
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
                  <span key={`blg-gap-${idx}`} className="blg-page-ellipsis">
                    ...
                  </span>
                ) : (
                  <button
                    key={`blg-page-${item}`}
                    type="button"
                    className={`blg-page-btn${safePage === item ? " active" : ""}`}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                type="button"
                className="blg-page-btn"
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
        </div>
      ) : null}

      {pendingDelete ? (
        <DeleteModal
          title={pendingDelete.title}
          submitting={false}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            void (async () => {
              try {
                await deletePost(pendingDelete.id);
                setToast("Blog post deleted");
                setPendingDelete(null);
              } catch (err) {
                setToast(
                  err instanceof Error
                    ? err.message
                    : "Failed to delete blog post."
                );
              }
            })();
          }}
        />
      ) : null}

      {toast ? <div className="blg-toast">{toast}</div> : null}
    </div>
  );
}