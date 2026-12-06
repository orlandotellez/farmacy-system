/* Best-selling products: the week's top products in the shared table surface,
   without pagination, with quantity and revenue per product. */

import { Package } from "lucide-react";
import { DataTable } from "@/components/ui";
import type { Column } from "@/components/ui";
import type { TopProduct } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils/format";
import styles from "./TopProductsTable.module.css";
import cardStyles from "./reportsCards.module.css";

const COLUMNS: Column<TopProduct>[] = [
  {
    key: "medicine_name",
    header: "Producto",
    render: (row) => <span className={styles.product}>{row.medicine_name}</span>,
  },
  {
    key: "quantity",
    header: "Cantidad",
    align: "right",
    width: "128px",
    render: (row) => <span className={styles.numeric}>{formatNumber(row.quantity)}</span>,
  },
  {
    key: "revenue",
    header: "Ingresos",
    align: "right",
    width: "148px",
    render: (row) => <span className={styles.numeric}>{formatCurrency(row.revenue)}</span>,
  },
];

export interface TopProductsTableProps {
  rows: TopProduct[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function TopProductsTable({ rows, loading, error, onRetry }: TopProductsTableProps) {
  return (
    <section>
      <div className={cardStyles.headingRow}>
        <h2 className={cardStyles.title}>Productos más vendidos</h2>
        <span className={cardStyles.meta}>Últimos 7 días</span>
      </div>
      <DataTable<TopProduct>
        columns={COLUMNS}
        rows={rows}
        rowKey={(row) => row.medicine_id}
        loading={loading}
        error={error ?? undefined}
        onRetry={onRetry}
        emptyIcon={Package}
        emptyTitle="Sin productos vendidos"
        emptyMessage="No hay ventas de productos en la última semana. Registrá ventas desde el punto de venta para ver el ranking."
      />
    </section>
  );
}
