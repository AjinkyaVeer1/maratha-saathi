import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface TableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: "left" | "center" | "right";
  width?: string;
}

interface DataTableProps<T> {
  columns: ReadonlyArray<TableColumn<T>>;
  data: ReadonlyArray<T>;
  rowKey: (row: T) => string;
  emptyMessage?: string;
  page?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (nextPage: number) => void;
}

function buildPageNumbers(
  current: number,
  total: number
): Array<number | "..."> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "..."> = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  emptyMessage = "No records match the current filters.",
  page,
  pageSize,
  totalItems,
  onPageChange,
}: DataTableProps<T>) {
  const showPagination =
    typeof page === "number" &&
    typeof pageSize === "number" &&
    typeof totalItems === "number" &&
    typeof onPageChange === "number" === false &&
    Boolean(onPageChange);

  const safeTotal = totalItems ?? 0;
  const safePage = page ?? 1;
  const safePageSize = pageSize ?? 8;
  const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize));
  const startIndex = safeTotal === 0 ? 0 : (safePage - 1) * safePageSize + 1;
  const endIndex = Math.min(safeTotal, safePage * safePageSize);
  const pageTokens = buildPageNumbers(safePage, totalPages);

  return (
    <div className="ms-table-card">
      <div className="ms-table-scroll">
        <table className="ms-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{
                    textAlign: col.align ?? "left",
                    width: col.width,
                  }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="ms-table-empty">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      style={{ textAlign: col.align ?? "left" }}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showPagination && onPageChange ? (
        <div className="ms-pagination-bar">
          <div className="ms-pagination-summary">
            Showing {startIndex}–{endIndex} of {safeTotal.toLocaleString("en-IN")}
          </div>

          <div className="ms-pagination-controls" aria-label="Pagination">
            <button
              type="button"
              className="ms-page-arrow"
              disabled={safePage <= 1}
              onClick={() => onPageChange(safePage - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={15} />
            </button>

            {pageTokens.map((token, idx) =>
              token === "..." ? (
                <span key={`ellipsis-${idx}`} className="ms-page-ellipsis">
                  ...
                </span>
              ) : (
                <button
                  key={token}
                  type="button"
                  className={`ms-page-btn${token === safePage ? " ms-page-btn-active" : ""}`}
                  onClick={() => onPageChange(token)}
                  aria-current={token === safePage ? "page" : undefined}
                >
                  {token}
                </button>
              )
            )}

            <button
              type="button"
              className="ms-page-arrow"
              disabled={safePage >= totalPages}
              onClick={() => onPageChange(safePage + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}