/* Pagination bar with the visible range label and Cajora's pill page buttons. */

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "@/lib/utils/cx";
import styles from "./Pagination.module.css";

export interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange(page: number): void;
}

function pageWindow(page: number, totalPages: number): Array<number | "gap"> {
  const candidates = [1, page - 1, page, page + 1, totalPages]
    .filter((candidate) => candidate >= 1 && candidate <= totalPages)
    .sort((a, b) => a - b);

  const window: Array<number | "gap"> = [];
  candidates.forEach((candidate, index) => {
    const previous = candidates[index - 1];
    if (previous !== undefined && candidate - previous > 1) window.push("gap");
    window.push(candidate);
  });
  return window;
}

export function Pagination({ page, totalPages, total, limit, onPageChange }: PaginationProps) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <nav className={styles.pagination} aria-label="Paginación">
      <p className={styles.range}>
        {start}–{end} de {total}
      </p>
      <div className={styles.buttons}>
        <button
          type="button"
          className={styles.pageBtn}
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Página anterior"
        >
          <ChevronLeft size={14} aria-hidden="true" />
        </button>
        {pageWindow(page, totalPages).map((item, index) =>
          item === "gap" ? (
            <span key={`gap-${index}`} className={styles.gap}>
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={cx(styles.pageBtn, item === page && styles.active)}
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className={styles.pageBtn}
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Página siguiente"
        >
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
