/* Data table surface with Cajora geometry, sticky header and built-in loading, empty and error states. */

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cx } from "@/lib/utils/cx";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TableSkeleton } from "@/components/ui/Skeleton";
import styles from "./DataTable.module.css";

export interface Column<T> {
  key: string;
  header: ReactNode;
  render?(row: T): ReactNode;
  width?: string;
  align?: "left" | "center" | "right";
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey(row: T): string;
  loading?: boolean;
  error?: string;
  onRetry?(): void;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyMessage?: string;
  onRowClick?(row: T): void;
  skeletonRows?: number;
  footer?: ReactNode;
}

function cellValue<T>(row: T, column: Column<T>): ReactNode {
  if (column.render) return column.render(row);
  const value = (row as unknown as Record<string, unknown>)[column.key];
  if (typeof value === "string" || typeof value === "number") return value;
  return null;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error,
  onRetry,
  emptyIcon,
  emptyTitle = "Sin resultados",
  emptyMessage = "No hay registros para mostrar.",
  onRowClick,
  skeletonRows = 5,
  footer,
}: DataTableProps<T>) {
  if (error) {
    return (
      <div className={styles.tableCard}>
        <ErrorState message={error} onRetry={onRetry} />
      </div>
    );
  }

  if (!loading && rows.length === 0) {
    return (
      <div className={styles.tableCard}>
        <EmptyState icon={emptyIcon} title={emptyTitle} message={emptyMessage} />
      </div>
    );
  }

  return (
    <div className={styles.tableCard}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" style={{ width: column.width, textAlign: column.align ?? "left" }}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeleton rows={skeletonRows} columns={columns.length} />
            ) : (
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  className={cx(onRowClick && styles.clickable)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (event.target !== event.currentTarget) return;
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                >
                  {columns.map((column) => (
                    <td key={column.key} style={{ textAlign: column.align ?? "left" }}>
                      {cellValue(row, column)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </div>
  );
}
