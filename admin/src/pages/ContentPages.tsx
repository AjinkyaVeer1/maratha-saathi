import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  type AppPlacement,
  type ContentPageRecord,
  type ContentStatus,
  type ContentVersionSnapshot,
  formatIsoToDisplayDate,
  getTodayIso,
  useContent,
} from "../context/ContentContext";
import { useMembers } from "../context/MembersContext";
import "../styles/content-pages.css";

const PLACEMENT_OPTIONS: readonly AppPlacement[] = [
  "Profile screen",
  "Sign-up",
  "Help & Support",
  "Upgrade Plan",
  "Payment",
  "View Profile",
  "Splash",
];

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
  "A",
  "TABLE",
  "THEAD",
  "TBODY",
  "TR",
  "TH",
  "TD",
  "DIV",
]);

const PAGE_SIZE = 8;

function sanitizeHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, "text/html");

  const cleanNode = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent ?? "");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const element = node as HTMLElement;
    const tag = element.tagName.toUpperCase();

    if (tag === "SCRIPT" || tag === "STYLE") {
      return null;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      const fragment = document.createDocumentFragment();
      element.childNodes.forEach((child) => {
        const cleaned = cleanNode(child);
        if (cleaned) fragment.appendChild(cleaned);
      });
      return fragment;
    }

    const cleanEl = document.createElement(tag.toLowerCase());
    if (tag === "A") {
      const href = element.getAttribute("href") ?? "";
      if (/^(https?:|mailto:|\/)/i.test(href.trim())) {
        cleanEl.setAttribute("href", href.trim());
        cleanEl.setAttribute("target", "_blank");
        cleanEl.setAttribute("rel", "noopener noreferrer");
      }
    }

    element.childNodes.forEach((child) => {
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

function slugifyTitle(title: string): string {
  const cleaned = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return cleaned ? `/${cleaned}` : "";
}

function normalizeSlug(raw: string): string {
  const trimmed = raw.trim().toLowerCase().replace(/^\/+/, "");
  const cleaned = trimmed
    .replace(/[^a-z0-9/-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/\/+/g, "/");
  return cleaned ? `/${cleaned}` : "";
}

function formatPlacementsSummary(placements: AppPlacement[]): string {
  if (placements.length === 0) return "Not shown";
  return placements
    .map((p) => (p === "Profile screen" ? "Profile" : p))
    .join(", ");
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

interface DeleteModalProps {
  page: ContentPageRecord;
  onCancel: () => void;
  onConfirm: () => void;
}

function DeleteModal({ page, onCancel, onConfirm }: DeleteModalProps) {
  return (
    <div className="cnt-modal-backdrop" onClick={onCancel}>
      <div className="cnt-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="cnt-modal-title">Delete {page.title}?</h3>
        <p className="cnt-modal-text">
          This removes <strong>{page.slug}</strong> ({page.version}) from the
          admin content list and stops displaying it inside the app.
        </p>
        {page.isSystemRequired ? (
          <div className="cnt-modal-warn">
            The app relies on a {page.title} page during member sign-up. Make
            sure a replacement page is published before deleting.
          </div>
        ) : null}
        <div className="cnt-modal-actions">
          <button
            type="button"
            className="cnt-btn-outline"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cnt-btn-danger-solid"
            onClick={onConfirm}
          >
            Delete page
          </button>
        </div>
      </div>
    </div>
  );
}

interface ContentEditorProps {
  existing?: ContentPageRecord;
  initialReadOnly: boolean;
  onToast: (message: string) => void;
}

function ContentEditor({
  existing,
  initialReadOnly,
  onToast,
}: ContentEditorProps) {
  const navigate = useNavigate();
  const { refreshAll } = useMembers();
  const { pages, createPage, updatePage, deletePage } = useContent();

  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [readOnly, setReadOnly] = useState(
    existing ? initialReadOnly : false
  );
  const [title, setTitle] = useState(existing?.title ?? "");
  const [slug, setSlug] = useState(existing?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(existing)
  );
  const [status, setStatus] = useState<ContentStatus>(
    existing?.status ?? "Draft"
  );
  const [placements, setPlacements] = useState<AppPlacement[]>(
    existing ? [...existing.placements] : []
  );
  const [effectiveFrom, setEffectiveFrom] = useState(
    existing?.effectiveFrom ?? getTodayIso()
  );
  const [askReaccept, setAskReaccept] = useState(
    existing?.askReaccept ?? false
  );
  const [contentHtml, setContentHtml] = useState(
    existing?.contentHtml ?? "<h2>Heading</h2><p>Start writing here...</p>"
  );
  const [syncVersion, setSyncVersion] = useState(0);

  const [linkBarOpen, setLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Sync HTML into contentEditable on mount, mode flip, or version restore
  useEffect(() => {
    if (!readOnly && editorRef.current) {
      editorRef.current.innerHTML = sanitizeHtml(contentHtml);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly, syncVersion]);

  const sanitizedReadHtml = useMemo(
    () => sanitizeHtml(contentHtml),
    [contentHtml]
  );

  const togglePlacement = (item: AppPlacement) => {
    if (readOnly) return;
    setPlacements((prev) =>
      prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item]
    );
  };

  const focusEditor = () => {
    editorRef.current?.focus();
  };

  const runFormat = (command: string, value?: string) => {
    if (readOnly) return;
    focusEditor();
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setContentHtml(editorRef.current.innerHTML);
    }
  };

  const handleOpenLinkBar = () => {
    if (readOnly) return;
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    } else {
      savedRangeRef.current = null;
    }
    setLinkUrl("https://");
    setLinkBarOpen(true);
  };

  const handleApplyLink = () => {
    const trimmed = linkUrl.trim();
    if (!/^(https?:|mailto:|\/)/i.test(trimmed)) {
      setError("Enter a valid link starting with https://, mailto:, or /.");
      return;
    }

    focusEditor();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }

    document.execCommand("createLink", false, trimmed);
    if (editorRef.current) {
      setContentHtml(editorRef.current.innerHTML);
    }
    setLinkBarOpen(false);
    setError(null);
  };

  const handleInsertTable = () => {
    const tableMarkup = `<table><thead><tr><th>Column 1</th><th>Column 2</th></tr></thead><tbody><tr><td>Value 1</td><td>Value 2</td></tr></tbody></table><p></p>`;
    runFormat("insertHTML", tableMarkup);
  };

  const handleRestoreVersion = (snapshot: ContentVersionSnapshot) => {
    setTitle(snapshot.title);
    setEffectiveFrom(snapshot.effectiveFrom);
    setContentHtml(snapshot.contentHtml);
    setReadOnly(false);
    setSyncVersion((prev) => prev + 1);
    onToast(
      `Loaded ${snapshot.version} into editor — publish or save draft to keep it`
    );
  };

  const handleSave = async (
    publishNewVersion: boolean,
    overrideStatus?: ContentStatus
  ) => {
    const nextTitle = title.trim();
    const nextSlug = normalizeSlug(slug || slugifyTitle(nextTitle));
    const currentHtml =
      !readOnly && editorRef.current
        ? editorRef.current.innerHTML
        : contentHtml;
    const cleanHtml = sanitizeHtml(currentHtml);

    if (!nextTitle) {
      setError("Please enter a page title.");
      return;
    }
    if (!nextSlug) {
      setError("Please enter a valid URL slug (e.g. /privacy-policy).");
      return;
    }

    const duplicateSlug = pages.some(
      (item) => item.slug === nextSlug && item.id !== existing?.id
    );
    if (duplicateSlug) {
      setError(`Another page already uses the slug ${nextSlug}.`);
      return;
    }

    const nextStatus: ContentStatus = overrideStatus ?? status;
    setError(null);
    setSaving(true);

    try {
      if (existing) {
        const updated = await updatePage(
          existing.id,
          {
            title: nextTitle,
            slug: nextSlug,
            status: nextStatus,
            placements,
            effectiveFrom,
            askReaccept,
            contentHtml: cleanHtml,
          },
          { publishNewVersion }
        );
        await refreshAll();
        onToast(
          publishNewVersion
            ? `Published ${nextTitle} (${updated?.version ?? existing.version})`
            : `Saved draft for ${nextTitle}`
        );
      } else {
        const created = await createPage({
          title: nextTitle,
          slug: nextSlug,
          status: nextStatus,
          placements,
          effectiveFrom,
          askReaccept,
          contentHtml: cleanHtml,
        });
        await refreshAll();
        onToast(
          nextStatus === "Live"
            ? `Published ${created.title}`
            : `Draft created for ${created.title}`
        );
      }
      navigate("/content");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save content page."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!existing) return;
    setSaving(true);
    try {
      await deletePage(existing.id);
      await refreshAll();
      setDeleteOpen(false);
      onToast(`${existing.title} deleted`);
      navigate("/content");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete content page."
      );
    } finally {
      setSaving(false);
    }
  };

  const displayVersion =
    existing?.version ?? (status === "Live" ? "v1.0" : "v0.1");

  return (
    <div className="cnt-wrap">
      <button
        type="button"
        className="cnt-back-btn"
        onClick={() => navigate("/content")}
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
        <span>Content / {existing ? existing.title : "New page"}</span>
      </button>

      <div className="cnt-editor-header">
        <div className="cnt-editor-title-wrap">
          <h2 className="cnt-editor-title">
            {title.trim() || "Untitled page"}
          </h2>
          <span
            className={
              status === "Live"
                ? "cnt-badge cnt-badge-green"
                : "cnt-badge cnt-badge-gray"
            }
          >
            {status}
          </span>
          <span className="cnt-badge cnt-badge-version">{displayVersion}</span>
        </div>

        <div className="cnt-editor-actions">
          {existing ? (
            <div className="cnt-segmented" role="group" aria-label="View mode">
              <button
                type="button"
                className={`cnt-seg-btn${readOnly ? " active" : ""}`}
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
                className={`cnt-seg-btn${!readOnly ? " active" : ""}`}
                onClick={() => setReadOnly(false)}
              >
                Edit
              </button>
            </div>
          ) : null}

          {existing ? (
            <button
              type="button"
              className="cnt-btn-outline danger"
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
                className="cnt-btn-outline"
                disabled={saving}
                onClick={() => {
                  void handleSave(false, "Draft");
                }}
              >
                Save draft
              </button>
              <button
                type="button"
                className="cnt-btn-primary"
                disabled={saving}
                onClick={() => {
                  void handleSave(true, "Live");
                }}
              >
                {saving ? "Saving..." : "Publish new version"}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {error ? <p className="cnt-error-text">{error}</p> : null}

      <div className="cnt-editor-grid">
        <div className="cnt-editor-main">
          <div className="cnt-card">
            <div className="cnt-two-col">
              <div className="cnt-field">
                <label htmlFor="cnt-title" className="cnt-label">
                  Page title
                </label>
                <input
                  id="cnt-title"
                  type="text"
                  className="cnt-input"
                  placeholder="e.g. Privacy Policy"
                  disabled={readOnly}
                  value={title}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setTitle(nextVal);
                    if (!slugManuallyEdited) {
                      setSlug(slugifyTitle(nextVal));
                    }
                    setError(null);
                  }}
                />
                <span className="cnt-hint">
                  Shown at the top of the screen in the app
                </span>
              </div>

              <div className="cnt-field">
                <label htmlFor="cnt-slug" className="cnt-label">
                  URL slug
                </label>
                <input
                  id="cnt-slug"
                  type="text"
                  className="cnt-input"
                  placeholder="/privacy-policy"
                  disabled={readOnly}
                  value={slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSlug(e.target.value);
                    setError(null);
                  }}
                />
              </div>
            </div>

            <div className="cnt-field">
              <span className="cnt-label">Content</span>

              {readOnly ? (
                <div
                  className="cnt-read-surface cnt-prose"
                  dangerouslySetInnerHTML={{ __html: sanitizedReadHtml }}
                />
              ) : (
                <div className="cnt-rte-box">
                  <div
                    className="cnt-rte-toolbar"
                    role="toolbar"
                    aria-label="Text formatting"
                  >
                    <button
                      type="button"
                      className="cnt-rte-btn"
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
                      className="cnt-rte-btn"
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
                      className="cnt-rte-btn"
                      title="Underline"
                      style={{ textDecoration: "underline" }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("underline");
                      }}
                    >
                      U
                    </button>

                    <span className="cnt-rte-sep" aria-hidden="true" />

                    <button
                      type="button"
                      className="cnt-rte-btn"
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
                      className="cnt-rte-btn"
                      title="Heading 3"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("formatBlock", "H3");
                      }}
                    >
                      H3
                    </button>

                    <span className="cnt-rte-sep" aria-hidden="true" />

                    <button
                      type="button"
                      className="cnt-rte-btn"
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
                      className="cnt-rte-btn"
                      title="Numbered list"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("insertOrderedList");
                      }}
                    >
                      1. List
                    </button>

                    <span className="cnt-rte-sep" aria-hidden="true" />

                    <button
                      type="button"
                      className="cnt-rte-btn"
                      title="Insert link"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleOpenLinkBar();
                      }}
                    >
                      Link
                    </button>
                    <button
                      type="button"
                      className="cnt-rte-btn"
                      title="Insert 2x2 table"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleInsertTable();
                      }}
                    >
                      Table
                    </button>

                    <span className="cnt-rte-sep" aria-hidden="true" />

                    <button
                      type="button"
                      className="cnt-rte-btn"
                      title="Undo"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("undo");
                      }}
                    >
                      Undo
                    </button>
                    <button
                      type="button"
                      className="cnt-rte-btn"
                      title="Redo"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        runFormat("redo");
                      }}
                    >
                      Redo
                    </button>
                  </div>

                  {linkBarOpen ? (
                    <div className="cnt-link-bar">
                      <input
                        type="url"
                        className="cnt-link-input"
                        placeholder="https://marathasaathi.com"
                        value={linkUrl}
                        onChange={(e) => setLinkUrl(e.target.value)}
                      />
                      <button
                        type="button"
                        className="cnt-btn-primary"
                        style={{ height: 32, padding: "0 12px", fontSize: 12 }}
                        onClick={handleApplyLink}
                      >
                        Apply
                      </button>
                      <button
                        type="button"
                        className="cnt-btn-outline"
                        style={{ height: 32, padding: "0 10px", fontSize: 12 }}
                        onClick={() => setLinkBarOpen(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : null}

                  <div
                    ref={editorRef}
                    className="cnt-rte-surface cnt-prose"
                    contentEditable
                    suppressContentEditableWarning
                    aria-label="Page content editor"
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
        </div>

        <div className="cnt-editor-side">
          <div className="cnt-card">
            <h3 className="cnt-section-title">Page settings</h3>

            <div className="cnt-field">
              <label htmlFor="cnt-status" className="cnt-label">
                Status
              </label>
              <select
                id="cnt-status"
                className="cnt-select"
                disabled={readOnly}
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
              >
                <option value="Live">Live</option>
                <option value="Draft">Draft</option>
              </select>
            </div>

            <div className="cnt-field">
              <span className="cnt-label">Shown in app</span>
              <div className="cnt-chip-group">
                {PLACEMENT_OPTIONS.map((placement) => {
                  const checked = placements.includes(placement);
                  return (
                    <button
                      key={placement}
                      type="button"
                      disabled={readOnly}
                      className={`cnt-check-chip${checked ? " checked" : ""}`}
                      onClick={() => togglePlacement(placement)}
                    >
                      <span className="cnt-check-box" aria-hidden="true">
                        {checked ? "✓" : ""}
                      </span>
                      <span>{placement}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cnt-field">
              <label htmlFor="cnt-effective" className="cnt-label">
                Effective from
              </label>
              <input
                id="cnt-effective"
                type="date"
                className="cnt-input"
                disabled={readOnly}
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
              />
            </div>

            <div className="cnt-toggle-row">
              <div className="cnt-toggle-copy">
                <span className="cnt-label">Ask members to accept again</span>
                <span className="cnt-hint">
                  Members see a prompt on next app open
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={askReaccept}
                disabled={readOnly}
                className={`cnt-switch${askReaccept ? " on" : ""}`}
                onClick={() => setAskReaccept((prev) => !prev)}
              >
                <span className="cnt-switch-knob" />
              </button>
            </div>
          </div>

          <div className="cnt-card">
            <h3 className="cnt-section-title">Version history</h3>

            {existing ? (
              <>
                <div className="cnt-version-list">
                  {existing.versions.map((ver, idx) => (
                    <div
                      key={`${ver.version}-${idx}`}
                      className="cnt-version-row"
                    >
                      <span className="cnt-version-meta">
                        <strong>{ver.version}</strong> &bull; {ver.dateLabel}
                      </span>
                      {idx === 0 ? (
                        <span
                          className={
                            ver.status === "Live"
                              ? "cnt-badge cnt-badge-green"
                              : "cnt-badge cnt-badge-gray"
                          }
                        >
                          {ver.status}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="cnt-restore-btn"
                          onClick={() => handleRestoreVersion(ver)}
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <span className="cnt-hint">
                  Edited by {existing.updatedBy} on {existing.lastUpdatedLabel}
                </span>
              </>
            ) : (
              <span className="cnt-hint">
                Version history starts after you save or publish this page.
              </span>
            )}
          </div>

          {existing ? (
            <div className="cnt-card cnt-danger-card">
              <h3 className="cnt-danger-title">Delete page</h3>
              <p className="cnt-danger-text">
                {existing.isSystemRequired
                  ? `The app needs a ${existing.title} page to sign members up. Replace it before deleting.`
                  : "Removes this page from the admin list and hides it inside the app."}
              </p>
              <button
                type="button"
                className="cnt-btn-outline danger"
                disabled={saving}
                onClick={() => setDeleteOpen(true)}
              >
                Delete page
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {deleteOpen && existing ? (
        <DeleteModal
          page={existing}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      ) : null}
    </div>
  );
}

interface ContentPagesProps {
  mode?: "list" | "new" | "detail";
}

export function ContentPages({ mode = "list" }: ContentPagesProps) {
  const { pageId } = useParams<{ pageId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshAll } = useMembers();
  const { pages, loading, error, deletePage } = useContent();

  const statusDropdownRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ContentStatus>(
    "All"
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<ContentPageRecord | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        statusDropdownRef.current &&
        !statusDropdownRef.current.contains(event.target as Node)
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

  const kpis = useMemo(() => {
    const livePages = pages.filter((item) => item.status === "Live");
    const draftCount = pages.length - livePages.length;
    const latestLive = [...livePages].sort(
      (a, b) => b.updatedAtMs - a.updatedAtMs
    )[0];

    return {
      total: pages.length,
      liveCount: livePages.length,
      draftCount,
      latestDate:
        latestLive?.lastUpdatedLabel ?? formatIsoToDisplayDate(getTodayIso()),
      latestSub: latestLive
        ? `${latestLive.title} ${latestLive.version}`
        : "No published page yet",
    };
  }, [pages]);

  const filteredPages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return pages.filter((item) => {
      if (statusFilter !== "All" && item.status !== statusFilter) return false;
      if (query) {
        const matches =
          item.title.toLowerCase().includes(query) ||
          item.slug.toLowerCase().includes(query) ||
          item.updatedBy.toLowerCase().includes(query);
        if (!matches) return false;
      }
      return true;
    });
  }, [pages, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPages.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredPages.slice(start, start + PAGE_SIZE);
  }, [filteredPages, safePage]);

  if (mode === "new") {
    return (
      <>
        <ContentEditor
          key="new-content-page"
          initialReadOnly={false}
          onToast={setToast}
        />
        {toast ? <div className="cnt-toast">{toast}</div> : null}
      </>
    );
  }

  if (mode === "detail" || pageId) {
    const selected = pages.find((item) => item.id === pageId);
    if (!selected) {
      return (
        <div className="cnt-wrap">
          <button
            type="button"
            className="cnt-back-btn"
            onClick={() => navigate("/content")}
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
            <span>Content</span>
          </button>
          <div className="cnt-card">
            {loading ? "Loading content page..." : "Content page not found."}
          </div>
        </div>
      );
    }

    const startReadOnly = searchParams.get("view") === "read";
    return (
      <>
        <ContentEditor
          key={`${selected.id}-${startReadOnly ? "read" : "edit"}`}
          existing={selected}
          initialReadOnly={startReadOnly}
          onToast={setToast}
        />
        {toast ? <div className="cnt-toast">{toast}</div> : null}
      </>
    );
  }

  const startIndex =
    filteredPages.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredPages.length);

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deletePage(pendingDelete.id);
      await refreshAll();
      setPendingDelete(null);
      setToast(`${pendingDelete.title} deleted`);
    } catch (err) {
      setToast(
        err instanceof Error ? err.message : "Failed to delete content page."
      );
    }
  };

  return (
    <div className="cnt-wrap">
      <div className="cnt-page-head">
        <p className="cnt-page-subtitle">
          Privacy Policy, Terms of Services and other pages members read inside
          the app.
        </p>
        {error ? <span className="cnt-error-text">{error}</span> : null}
      </div>

      {/* Acceptance % uses sample figure until backend tracks policy consent */}
      <div className="cnt-kpi-grid">
        <div className="cnt-kpi-card">
          <span className="cnt-kpi-label">Pages</span>
          <span className="cnt-kpi-value">{kpis.total}</span>
          <span className="cnt-kpi-sub">
            {kpis.liveCount} live, {kpis.draftCount} draft
          </span>
        </div>
        <div className="cnt-kpi-card">
          <span className="cnt-kpi-label">Last policy update</span>
          <span className="cnt-kpi-value">{kpis.latestDate}</span>
          <span className="cnt-kpi-sub">{kpis.latestSub}</span>
        </div>
        <div className="cnt-kpi-card">
          <span className="cnt-kpi-label">Accepted latest Terms</span>
          <span className="cnt-kpi-value">97%</span>
          <span className="cnt-kpi-sub">378 members yet to accept</span>
        </div>
      </div>

      <div className="cnt-card cnt-toolbar-card">
        <button
          type="button"
          className="cnt-btn-create"
          onClick={() => navigate("/content/new")}
        >
          <span>+ Create page</span>
        </button>

        <div className="cnt-controls-right">
          <form
            className="cnt-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
            }}
          >
            <input
              type="text"
              className="cnt-search-input"
              placeholder="Search page or slug"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              aria-label="Search content pages"
            />
            <button
              type="submit"
              className="cnt-search-btn"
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

          <div className="cnt-dropdown" ref={statusDropdownRef}>
            <button
              type="button"
              className={`cnt-dropdown-trigger${dropdownOpen ? " open" : ""}${
                statusFilter !== "All" ? " selected" : ""
              }`}
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
              onClick={() => setDropdownOpen((prev) => !prev)}
            >
              <span>Status: {statusFilter}</span>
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
                className="cnt-dropdown-menu"
                role="listbox"
                aria-label="Filter by status"
              >
                {(["All", "Live", "Draft"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={statusFilter === option}
                    className={`cnt-dropdown-option${
                      statusFilter === option ? " active" : ""
                    }`}
                    onClick={() => {
                      setStatusFilter(option);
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

      <div className="cnt-table-card">
        <div className="cnt-table-scroll">
          <table className="cnt-table">
            <thead>
              <tr>
                <th>Page</th>
                <th>Slug</th>
                <th>Version</th>
                <th>Status</th>
                <th>Shown in app</th>
                <th>Last updated</th>
                <th>Updated by</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="cnt-empty-row">
                    Loading content pages...
                  </td>
                </tr>
              ) : pagedRows.length > 0 ? (
                pagedRows.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="cnt-title-cell">
                        <span className="cnt-row-title" title={item.title}>
                          {item.title}
                        </span>
                        {item.askReaccept ? (
                          <span className="cnt-row-sub">
                            Needs re-acceptance on change
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <span className="cnt-slug-text">{item.slug}</span>
                    </td>
                    <td>{item.version}</td>
                    <td>
                      <span
                        className={
                          item.status === "Live"
                            ? "cnt-badge cnt-badge-green"
                            : "cnt-badge cnt-badge-gray"
                        }
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>{formatPlacementsSummary(item.placements)}</td>
                    <td>{item.lastUpdatedLabel}</td>
                    <td>{item.updatedBy}</td>
                    <td>
                      <div className="cnt-actions-cell">
                        <button
                          type="button"
                          className="cnt-action-btn"
                          onClick={() =>
                            navigate(`/content/${item.id}?view=read`)
                          }
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="cnt-action-btn"
                          onClick={() => navigate(`/content/${item.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="cnt-action-btn danger"
                          onClick={() => setPendingDelete(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="cnt-empty-row">
                    No content pages match your search or selected status.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filteredPages.length > 0 ? (
        <div className="cnt-pagination">
          <span className="cnt-page-summary">
            Showing {startIndex} to {endIndex} of {filteredPages.length}
          </span>
          <div className="cnt-page-controls">
            <button
              type="button"
              className="cnt-page-btn"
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
                <span
                  key={`cnt-gap-${idx}`}
                  style={{ fontSize: 12, color: "#7d736c", padding: "0 4px" }}
                >
                  ...
                </span>
              ) : (
                <button
                  key={`cnt-page-${item}`}
                  type="button"
                  className={`cnt-page-btn${safePage === item ? " active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              className="cnt-page-btn"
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
          page={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      ) : null}

      {toast ? <div className="cnt-toast">{toast}</div> : null}
    </div>
  );
}