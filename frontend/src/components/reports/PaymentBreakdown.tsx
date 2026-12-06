/* Payment methods card: today's takings per payment method as proportional
   token-coloured bars with their count and total. */

import { CreditCard } from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { formatCurrency, formatNumber } from "@/lib/utils/format";
import type { PaymentRow } from "./reportsData";
import styles from "./PaymentBreakdown.module.css";
import cardStyles from "./reportsCards.module.css";

export interface PaymentBreakdownProps {
  rows: PaymentRow[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function PaymentBreakdown({ rows, loading, error, onRetry }: PaymentBreakdownProps) {
  return (
    <Card>
      <CardHeader>
        <h2 className={cardStyles.title}>Métodos de pago</h2>
        <span className={cardStyles.meta}>Ventas de hoy</span>
      </CardHeader>
      <CardBody>
        {loading ? (
          <div className={cardStyles.skeletonStack} aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} height="2.5rem" radius="var(--radius-md)" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="Sin cobros registrados"
            message="Todavía no hay ventas cobradas hoy. Los métodos aparecen en cuanto se registra el primer cobro."
          />
        ) : (
          <ul className={styles.list}>
            {rows.map((row) => (
              <li key={row.method} className={styles.row}>
                <div className={styles.rowHead}>
                  <span className={styles.method}>{row.label}</span>
                  <span className={styles.count}>
                    {row.count === 1 ? "1 venta" : `${formatNumber(row.count)} ventas`}
                  </span>
                  <span className={styles.total}>{formatCurrency(row.total)}</span>
                </div>
                <div className={styles.track}>
                  <span className={styles.fill} style={{ width: `${row.width}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
