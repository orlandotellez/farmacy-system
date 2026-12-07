/* Batch view: paginated lot listing whose scope decides the endpoint, the empty
   copy and whether expiry is the leading concern, plus the search bar and the
   row detail panel. */

import { useState } from "react";
import { CalendarClock, Package, PackageX } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge, DataTable, Pagination } from "@/components/ui";
import type { Column } from "@/components/ui";
import { FilterBar, SearchField } from "@/components/filters";
import type { Batch } from "@/lib/api";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils/format";
import { BatchPanel } from "./BatchPanel";
import { useBatchesQuery } from "./useBatchesQuery";
import type { BatchScope } from "./useBatchesQuery";
import { expiryLabel, expiryTone } from "./inventoryOptions";
import styles from "./inventoryTables.module.css";

const COLUMNS: Column<Batch>[] = [
  {
    key: "batch_number",
    header: "Lote",
    render: (row) => (
      <span className={styles.primaryCell}>
        <span className={styles.primaryName}>{row.batch_number}</span>
        <span className={styles.meta}>{row.supplier_name ?? "Sin proveedor"}</span>
      </span>
    ),
  },
  {
    key: "medicine_name",
    header: "Medicamento",
    render: (row) => row.medicine_name ?? <span className={styles.mutedValue}>Sin medicamento</span>,
  },
  {
    key: "expiry_date",
    header: "Vencimiento",
    render: (row) => (
      <span className={styles.badgeCell}>
        <Badge tone={expiryTone(row.expiry_date)}>{expiryLabel(row.expiry_date)}</Badge>
        <span className={styles.mutedValue}>{formatDate(row.expiry_date)}</span>
      </span>
    ),
  },
  {
    key: "quantity",
    header: "Cantidad",
    align: "right",
    render: (row) => <span className={styles.numeric}>{formatNumber(row.quantity)}</span>,
  },
  {
    key: "unit_cost",
    header: "Costo",
    align: "right",
    render: (row) =>
      row.unit_cost === null || row.unit_cost === undefined ? (
        <span className={styles.mutedValue}>—</span>
      ) : (
        <span className={styles.numeric}>{formatCurrency(row.unit_cost)}</span>
      ),
  },
];

interface BatchScopeCopy {
  icon: LucideIcon;
  emptyTitle: string;
  emptyMessage: string;
}

const SCOPE_COPY: Record<BatchScope, BatchScopeCopy> = {
  all: {
    icon: Package,
    emptyTitle: "Sin lotes registrados",
    emptyMessage:
      "Los lotes se crean al recibir una orden de compra. Recibí una orden aprobada para ver el primero.",
  },
  expiring: {
    icon: CalendarClock,
    emptyTitle: "Sin lotes por vencer",
    emptyMessage: "Ningún lote vence dentro de los próximos 60 días.",
  },
  expired: {
    icon: PackageX,
    emptyTitle: "Sin lotes vencidos",
    emptyMessage: "Ningún lote registrado superó su fecha de vencimiento.",
  },
};

export interface BatchesViewProps {
  scope: BatchScope;
  reloadToken: number;
}

export function BatchesView({ scope, reloadToken }: BatchesViewProps) {
  const { items, loading, error, page, limit, total, totalPages, search, setSearch, setPage, refresh } =
    useBatchesQuery(scope, reloadToken);
  const [selected, setSelected] = useState<Batch | null>(null);
  const copy = SCOPE_COPY[scope];

  return (
    <>
      <FilterBar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Buscar lote, medicamento o proveedor…"
            label="Buscar lote"
          />
        }
      />

      <DataTable<Batch>
        columns={COLUMNS}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={(row) => setSelected(row)}
        emptyIcon={copy.icon}
        emptyTitle={copy.emptyTitle}
        emptyMessage={copy.emptyMessage}
        footer={
          <div className={styles.paginationSlot}>
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              limit={limit}
              onPageChange={setPage}
            />
          </div>
        }
      />

      <BatchPanel open={selected !== null} batch={selected} onClose={() => setSelected(null)} />
    </>
  );
}
