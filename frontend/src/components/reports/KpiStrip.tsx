/* KPI strip for the reports screen: four metric cards with a token label, a
   tabular figure and a muted secondary line. */

import { Card, ErrorState, Skeleton } from "@/components/ui";
import type { DashboardReports, FinancialReport } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils/format";
import styles from "./KpiStrip.module.css";

export interface KpiStripProps {
  dashboard: DashboardReports | null;
  financial: FinancialReport | null;
  rangeRevenue: number;
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

interface Kpi {
  label: string;
  value: string;
  secondary: string;
}

function percent(value: number): string {
  return `${formatNumber(value, undefined, { maximumFractionDigits: 1 })}%`;
}

function buildKpis(
  dashboard: DashboardReports,
  financial: FinancialReport | null,
  rangeRevenue: number,
): Kpi[] {
  return [
    {
      label: "Ventas de hoy",
      value: formatNumber(dashboard.today.sales_count),
      secondary: `${formatNumber(dashboard.today.items_sold)} ítems vendidos`,
    },
    {
      label: "Ingresos del período",
      value: formatCurrency(rangeRevenue),
      secondary: financial ? `Margen ${percent(financial.profit_margin)}` : "Sin reporte financiero",
    },
    {
      label: "Ticket promedio",
      value: formatCurrency(dashboard.today.average_ticket),
      secondary: `Hoy · ${formatCurrency(dashboard.today.revenue)} facturados`,
    },
    {
      label: "Productos bajo stock",
      value: formatNumber(dashboard.low_stock_count),
      secondary: `${formatNumber(dashboard.out_of_stock_count)} sin stock · ${formatNumber(dashboard.expiring_soon_count)} por vencer`,
    },
  ];
}

export function KpiStrip({
  dashboard,
  financial,
  rangeRevenue,
  loading,
  error,
  onRetry,
}: KpiStripProps) {
  if (error) {
    return <ErrorState title="Sin indicadores" message={error} onRetry={onRetry} />;
  }

  if (loading || !dashboard) {
    return (
      <div className={styles.grid} aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <Card key={index} className={styles.card}>
            <Skeleton height="0.7rem" width="55%" />
            <Skeleton height="1.25rem" width="40%" />
            <Skeleton height="0.7rem" width="70%" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      {buildKpis(dashboard, financial, rangeRevenue).map((kpi) => (
        <Card key={kpi.label} className={styles.card}>
          <span className={styles.label}>{kpi.label}</span>
          <span className={styles.value}>{kpi.value}</span>
          <span className={styles.secondary}>{kpi.secondary}</span>
        </Card>
      ))}
    </div>
  );
}
