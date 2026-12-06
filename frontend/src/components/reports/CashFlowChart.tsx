/* Cash flow card: revenue against purchases for the selected range as a
   grouped bar chart, shown only when the financial report answered. */

import { Wallet } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardBody, CardHeader, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import type { FinancialReport } from "@/lib/api";
import { formatCurrency } from "@/lib/utils/format";
import { shortPeriodLabel } from "./dateRange";
import {
  AXIS_TICK,
  GRID_STROKE,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
  compactAxis,
  currencyTooltip,
} from "./chartTheme";
import styles from "./CashFlowChart.module.css";
import cardStyles from "./reportsCards.module.css";

export interface CashFlowChartProps {
  report: FinancialReport | null;
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function CashFlowChart({ report, loading, error, onRetry }: CashFlowChartProps) {
  if (!loading && !error && report === null) return null;

  const rows = (report?.cash_flow ?? []).map((item) => ({
    label: shortPeriodLabel(item.period),
    revenue: item.revenue,
    purchases: item.purchases,
  }));
  const totals = rows.reduce(
    (sum, row) => ({
      revenue: sum.revenue + row.revenue,
      purchases: sum.purchases + row.purchases,
    }),
    { revenue: 0, purchases: 0 },
  );

  return (
    <Card>
      <CardHeader>
        <h2 className={cardStyles.title}>Flujo de caja</h2>
        <span className={styles.legend}>
          <span className={styles.legendItem}>
            <span className={styles.dotRevenue} aria-hidden="true" />
            Ingresos
          </span>
          <span className={styles.legendItem}>
            <span className={styles.dotPurchases} aria-hidden="true" />
            Compras
          </span>
        </span>
      </CardHeader>
      <CardBody>
        {loading ? (
          <div className={cardStyles.skeletonStack} aria-hidden="true">
            <Skeleton height="0.75rem" width="24%" />
            <Skeleton height="200px" radius="var(--radius-lg)" />
          </div>
        ) : error ? (
          <ErrorState title="Sin flujo de caja" message={error} onRetry={onRetry} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Sin movimientos en el período"
            message="El rango elegido no tiene ventas cobradas ni compras recibidas que afecten la caja."
          />
        ) : (
          <>
            <p className={styles.summary}>
              <span>Ingresos {formatCurrency(totals.revenue)}</span>
              <span>Compras {formatCurrency(totals.purchases)}</span>
              <span className={styles.balance}>
                Balance {formatCurrency(totals.revenue - totals.purchases)}
              </span>
            </p>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={4}>
                <CartesianGrid stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={12}
                />
                <YAxis
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                  tickFormatter={compactAxis}
                />
                <Tooltip
                  cursor={{ fill: "var(--accent)" }}
                  contentStyle={TOOLTIP_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                  itemStyle={TOOLTIP_ITEM_STYLE}
                  formatter={currencyTooltip}
                />
                <Bar
                  dataKey="revenue"
                  name="Ingresos"
                  fill="var(--primary)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="purchases"
                  name="Compras"
                  fill="var(--warning)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
      </CardBody>
    </Card>
  );
}
