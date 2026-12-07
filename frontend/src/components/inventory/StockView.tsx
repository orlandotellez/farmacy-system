/* Stock view: paginated medicine stock with its low-stock threshold, the
   availability badge, the search bar and the per-row detail panel that opens
   stock movements. */

import { useEffect, useState } from "react";
import { Pill } from "lucide-react";
import { Badge, DataTable, Pagination } from "@/components/ui";
import type { Column } from "@/components/ui";
import { useMedicinesQuery } from "@/components/medicines/useMedicinesQuery";
import { FilterBar, SearchField } from "@/components/filters";
import type { Medicine, ProductStock } from "@/lib/api";
import { formatNumber } from "@/lib/utils/format";
import { StockPanel } from "./StockPanel";
import { MovementModal } from "./MovementModal";
import { stockLabel, stockTone } from "./inventoryOptions";
import styles from "./inventoryTables.module.css";

function toProductStock(medicine: Medicine): ProductStock {
  return {
    medicine_id: medicine.id,
    medicine_name: medicine.commercial_name,
    stock: medicine.stock,
    low_stock_threshold: medicine.low_stock_threshold,
    is_low_stock: medicine.stock <= medicine.low_stock_threshold,
  };
}

const COLUMNS: Column<ProductStock>[] = [
  {
    key: "medicine_name",
    header: "Medicamento",
    render: (row) => <span className={styles.primaryName}>{row.medicine_name}</span>,
  },
  {
    key: "stock",
    header: "Stock",
    render: (row) => <span className={styles.numeric}>{formatNumber(row.stock)}</span>,
  },
  {
    key: "low_stock_threshold",
    header: "Umbral",
    render: (row) => (
      <span className={styles.mutedValue}>{formatNumber(row.low_stock_threshold)}</span>
    ),
  },
  {
    key: "status",
    header: "Estado",
    render: (row) => <Badge tone={stockTone(row)}>{stockLabel(row)}</Badge>,
  },
];

export interface StockViewProps {
  reloadToken: number;
}

export function StockView({ reloadToken }: StockViewProps) {
  const { items, loading, error, page, limit, total, totalPages, search, setSearch, setPage, refresh } =
    useMedicinesQuery();
  const [selected, setSelected] = useState<ProductStock | null>(null);
  const [movementTarget, setMovementTarget] = useState<ProductStock | null>(null);

  useEffect(() => {
    if (reloadToken > 0) refresh();
  }, [reloadToken, refresh]);

  return (
    <>
      <FilterBar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Buscar medicamento…"
            label="Buscar medicamento en stock"
          />
        }
      />

      <DataTable<ProductStock>
        columns={COLUMNS}
        rows={items.map(toProductStock)}
        rowKey={(row) => row.medicine_id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={(row) => setSelected(row)}
        emptyIcon={Pill}
        emptyTitle="Sin medicamentos en el catálogo"
        emptyMessage="Registrá medicamentos en el catálogo para ver su stock y su umbral acá."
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

      <StockPanel
        open={selected !== null}
        stock={selected}
        onClose={() => setSelected(null)}
        onMovement={(row) => {
          setSelected(null);
          setMovementTarget(row);
        }}
      />

      <MovementModal
        open={movementTarget !== null}
        initialMedicine={
          movementTarget === null
            ? null
            : { id: movementTarget.medicine_id, name: movementTarget.medicine_name }
        }
        onClose={() => setMovementTarget(null)}
        onSaved={() => {
          setMovementTarget(null);
          refresh();
        }}
      />
    </>
  );
}
