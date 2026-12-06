/* Recent sales card: the store's latest sales as a compact token-styled list
   with short id, client, method, time and total. */

import { Receipt } from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import type { RecentSale } from "@/lib/api";
import { formatCurrency, formatDateTime } from "@/lib/utils/format";
import { shortSaleId } from "@/components/pos/SaleSummary";
import { methodLabel } from "./reportsData";
import styles from "./RecentSalesList.module.css";
import cardStyles from "./reportsCards.module.css";

export interface RecentSalesListProps {
  sales: RecentSale[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function RecentSalesList({ sales, loading, error, onRetry }: RecentSalesListProps) {
  return (
    <Card>
      <CardHeader>
        <h2 className={cardStyles.title}>Últimas ventas</h2>
        <span className={cardStyles.meta}>Más recientes primero</span>
      </CardHeader>
      <CardBody>
        {loading ? (
          <div className={cardStyles.skeletonStack} aria-hidden="true">
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} height="1.5rem" radius="var(--radius-sm)" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : sales.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Sin ventas recientes"
            message="Cuando se registre la primera venta aparece acá con su total y su método de pago."
          />
        ) : (
          <ul className={styles.list}>
            {sales.map((sale) => (
              <li key={sale.id} className={styles.row}>
                <span className={styles.id}>#{shortSaleId(sale.id)}</span>
                <span className={styles.client}>{sale.client_name ?? "Consumidor final"}</span>
                <span className={styles.method}>{methodLabel(sale.payment_method)}</span>
                <span className={styles.time}>{formatDateTime(sale.created_at)}</span>
                <span className={styles.total}>{formatCurrency(sale.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
