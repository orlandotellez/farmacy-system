/* Low-stock view: backend alert list returned without pagination, with its own
   retry counter and a caption that surfaces the reported count. */

import { useCallback, useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { ApiError, inventoryApi } from "@/lib/api";
import type { ProductStock } from "@/lib/api";
import { Badge, DataTable } from "@/components/ui";
import type { Column } from "@/components/ui";
import { formatNumber } from "@/lib/utils/format";
import styles from "./inventoryTables.module.css";

const LOAD_ERROR = "No se pudo cargar el stock bajo";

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
    render: (row) => (
      <Badge tone={row.stock <= 0 ? "danger" : "warning"}>
        {row.stock <= 0 ? "Sin stock" : "Bajo mínimo"}
      </Badge>
    ),
  },
];

export interface LowStockViewProps {
  reloadToken: number;
}

export function LowStockView({ reloadToken }: LowStockViewProps) {
  const [items, setItems] = useState<ProductStock[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    inventoryApi
      .lowStock()
      .then((result) => {
        if (cancelled) return;
        setItems(result.data);
        setCount(result.count);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setItems([]);
        setCount(0);
        setError(cause instanceof ApiError ? cause.message : LOAD_ERROR);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadToken, retryKey]);

  const retry = useCallback(() => setRetryKey((key) => key + 1), []);

  return (
    <>
      {!loading && error === null && count > 0 ? (
        <p className={styles.caption}>
          <strong>{formatNumber(count)}</strong>{" "}
          {count === 1
            ? "medicamento está en o por debajo de su umbral."
            : "medicamentos están en o por debajo de su umbral."}
        </p>
      ) : null}
      <DataTable<ProductStock>
        columns={COLUMNS}
        rows={items}
        rowKey={(row) => row.medicine_id}
        loading={loading}
        error={error ?? undefined}
        onRetry={retry}
        emptyIcon={TriangleAlert}
        emptyTitle="Sin alertas de stock"
        emptyMessage="Ningún medicamento está en o por debajo de su umbral mínimo."
      />
    </>
  );
}
