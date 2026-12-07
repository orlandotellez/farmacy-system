/* Consolidated report: one row per store of the business with its sales, expenses and operation
   count, the business totals that never follow the row filter, the live/archived row filter and the
   read-only history of the row that was opened. */

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { Store } from "lucide-react";
import { Card, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import type {
  ConsolidatedReport as ConsolidatedReportData,
  ConsolidatedStoreReport,
} from "@/lib/api";
import { cx } from "@/lib/utils/cx";
import { formatCurrency, formatNumber } from "@/lib/utils/format";
import { ArchivedStoreHistory } from "./ArchivedStoreHistory";
import styles from "./ConsolidatedReport.module.css";

type StoreFilter = "all" | "live" | "archived";

const FILTER_OPTIONS: Array<{ value: StoreFilter; label: string }> = [
  { value: "all", label: "Todas" },
  { value: "live", label: "Activas" },
  { value: "archived", label: "Archivadas" },
];

const EMPTY_TITLE = "Sin sucursales";
const EMPTY_MESSAGES: Record<StoreFilter, string> = {
  all: "Este negocio todavía no tiene sucursales para mostrar.",
  live: "No hay sucursales activas en este negocio.",
  archived: "No hay sucursales archivadas en este negocio.",
};
const COLUMN_COUNT = 4;
const TOTALS_SCOPE =
  "Totales del negocio completo, con o sin filtro: las filas de la tabla son las que cambian.";

export interface ConsolidatedReportProps {
  from: string;
  to: string;
  report: ConsolidatedReportData | null;
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

function amount(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function matchesFilter(store: ConsolidatedStoreReport, filter: StoreFilter): boolean {
  if (filter === "all") return true;
  if (filter === "archived") return store.is_archived === true;
  return store.is_archived !== true;
}

export function ConsolidatedReport({
  from,
  to,
  report,
  loading,
  error,
  onRetry,
}: ConsolidatedReportProps) {
  const [filter, setFilter] = useState<StoreFilter>("all");
  const [openStore, setOpenStore] = useState<ConsolidatedStoreReport | null>(null);

  const totals = report?.totals ?? null;
  const rows = (report?.stores ?? []).filter((store) => matchesFilter(store, filter));
  const pending = loading && report === null;

  function openFromRow(store: ConsolidatedStoreReport, event: MouseEvent<HTMLTableRowElement>): void {
    event.currentTarget.focus();
    setOpenStore(store);
  }

  function openFromKey(
    store: ConsolidatedStoreReport,
    event: KeyboardEvent<HTMLTableRowElement>,
  ): void {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    setOpenStore(store);
  }

  if (error !== null) {
    return <ErrorState title="Consolidado no disponible" message={error} onRetry={onRetry} />;
  }

  if (pending) {
    return (
      <div className={styles.stack} aria-hidden="true">
        <div className={styles.totals}>
          {[0, 1, 2].map((index) => (
            <div key={index} className={styles.totalCard}>
              <Skeleton height="0.7rem" width="55%" />
              <Skeleton height="1.4rem" width="40%" />
            </div>
          ))}
        </div>
        <Card>
          <div className={styles.skeletonRows}>
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} height="0.9rem" width="100%" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (report === null) return null;

  return (
    <div className={styles.stack} aria-busy={loading}>
      <div className={styles.totals}>
        <article className={cx(styles.totalCard, styles.totalCardBrand)}>
          <span className={styles.totalLabel}>Ventas del negocio</span>
          <span className={styles.totalValue}>{formatCurrency(amount(totals?.total_revenue))}</span>
        </article>
        <article className={styles.totalCard}>
          <span className={styles.totalLabel}>Gastos del negocio</span>
          <span className={styles.totalValue}>{formatCurrency(amount(totals?.total_expenses))}</span>
        </article>
        <article className={styles.totalCard}>
          <span className={styles.totalLabel}>Operaciones</span>
          <span className={styles.totalValue}>{formatNumber(amount(totals?.total_sales))}</span>
        </article>
      </div>

      <p className={styles.totalsScope}>{TOTALS_SCOPE}</p>

      <div className={styles.filterRow}>
        <h2 className={styles.tableTitle}>Sucursales del negocio</h2>
        <div className={styles.filter} role="group" aria-label="Filtrar sucursales">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={cx(styles.filterButton, filter === option.value && styles.filterButtonActive)}
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Sucursal</th>
                <th scope="col" className={styles.numeric}>
                  Ventas
                </th>
                <th scope="col" className={styles.numeric}>
                  Gastos
                </th>
                <th scope="col" className={styles.numeric}>
                  Operaciones
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td className={styles.emptyCell} colSpan={COLUMN_COUNT}>
                    <EmptyState
                      icon={Store}
                      title={EMPTY_TITLE}
                      message={EMPTY_MESSAGES[filter]}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((store) => (
                  <tr
                    key={store.store_id}
                    className={styles.row}
                    tabIndex={0}
                    aria-haspopup="dialog"
                    onClick={(event) => openFromRow(store, event)}
                    onKeyDown={(event) => openFromKey(store, event)}
                  >
                    <th scope="row" className={styles.storeCell}>
                      <span className={styles.storeIdentity}>
                        <span className={styles.storeName}>{store.store_name}</span>
                        {store.is_primary && (
                          <span className={styles.badge}>Principal</span>
                        )}
                        {store.is_archived === true && (
                          <span className={cx(styles.badge, styles.badgeArchived)}>Archivada</span>
                        )}
                      </span>
                    </th>
                    <td className={styles.numeric}>{formatCurrency(amount(store.total_revenue))}</td>
                    <td className={styles.numeric}>{formatCurrency(amount(store.total_expenses))}</td>
                    <td className={styles.numeric}>{formatNumber(amount(store.total_sales))}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className={styles.storeCell}>
                  Total del negocio
                </th>
                <td className={styles.numeric}>{formatCurrency(amount(totals?.total_revenue))}</td>
                <td className={styles.numeric}>{formatCurrency(amount(totals?.total_expenses))}</td>
                <td className={styles.numeric}>{formatNumber(amount(totals?.total_sales))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      {openStore !== null && (
        <ArchivedStoreHistory
          storeId={openStore.store_id}
          storeName={openStore.store_name}
          isArchived={openStore.is_archived === true}
          isPrimary={openStore.is_primary}
          from={from}
          to={to}
          onClose={() => setOpenStore(null)}
        />
      )}
    </div>
  );
}
