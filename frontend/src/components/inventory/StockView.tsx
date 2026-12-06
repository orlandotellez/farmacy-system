/* Stock view: paginated medicine stock with its low-stock threshold and the
   availability badge derived from both values. */

import { useEffect } from "react";
import { Pill } from "lucide-react";
import { Badge, DataTable, Pagination } from "@/components/ui";
import type { BadgeTone, Column } from "@/components/ui";
import { useMedicinesQuery } from "@/components/medicines/useMedicinesQuery";
import type { Medicine, ProductStock } from "@/lib/api";
import { formatNumber } from "@/lib/utils/format";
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

function stockTone(row: ProductStock): BadgeTone {
  if (row.stock <= 0) return "danger";
  if (row.is_low_stock) return "warning";
  return "success";
}

function stockLabel(row: ProductStock): string {
  if (row.stock <= 0) return "Sin stock";
  if (row.is_low_stock) return "Bajo mínimo";
  return "Disponible";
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
  const { items, loading, error, page, limit, total, totalPages, setPage, refresh } =
    useMedicinesQuery();

  useEffect(() => {
    if (reloadToken > 0) refresh();
  }, [reloadToken, refresh]);

  return (
    <DataTable<ProductStock>
      columns={COLUMNS}
      rows={items.map(toProductStock)}
      rowKey={(row) => row.medicine_id}
      loading={loading}
      error={error ?? undefined}
      onRetry={refresh}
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
  );
}
