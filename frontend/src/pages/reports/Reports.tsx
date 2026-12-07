/* Reports screen: the analysis period, its KPI strip and the revenue, payment,
   product, recent sale and cash flow blocks that share one date range. */

import { PageTitle } from "@/components/ui";
import { useReportsQuery } from "@/components/reports/useReportsQuery";
import { RangeControls } from "@/components/reports/RangeControls";
import { KpiStrip } from "@/components/reports/KpiStrip";
import { RevenueChart } from "@/components/reports/RevenueChart";
import { PaymentBreakdown } from "@/components/reports/PaymentBreakdown";
import { TopProductsTable } from "@/components/reports/TopProductsTable";
import { RecentSalesList } from "@/components/reports/RecentSalesList";
import { CashFlowChart } from "@/components/reports/CashFlowChart";
import { formatRangeDate } from "@/components/reports/dateRange";
import { paymentRows, revenueInRange, trendPoints } from "@/components/reports/reportsData";
import styles from "./Reports.module.css";

export function Reports() {
  const {
    from,
    to,
    activePreset,
    dashboard,
    dashboardLoading,
    dashboardError,
    financial,
    financialLoading,
    financialError,
    setFrom,
    setTo,
    applyPreset,
    refresh,
  } = useReportsQuery();

  const range = { from, to };
  const points = trendPoints(dashboard, range);
  const dashboardPending = dashboardLoading && dashboard === null;
  const financialPending = financialLoading && financial === null;
  const periodLabel =
    from.length > 0 && to.length > 0
      ? `del ${formatRangeDate(from)} al ${formatRangeDate(to)}`
      : "sin período definido";

  return (
    <>
      <PageTitle
        eyebrow="Análisis"
        title="Reportes"
        subtitle={`Ingresos, métodos de pago y productos más vendidos ${periodLabel}.`}
        actions={
          <RangeControls
            from={from}
            to={to}
            activePreset={activePreset}
            onFromChange={setFrom}
            onToChange={setTo}
            onPresetChange={applyPreset}
          />
        }
      />

      <div className={styles.stack}>
        <KpiStrip
          dashboard={dashboard}
          financial={financial}
          rangeRevenue={revenueInRange(points)}
          loading={dashboardPending}
          error={dashboardError}
          onRetry={refresh}
        />

        <RevenueChart
          points={points}
          loading={dashboardPending}
          error={dashboardError}
          onRetry={refresh}
        />

        <PaymentBreakdown
          rows={paymentRows(dashboard)}
          loading={dashboardPending}
          error={dashboardError}
          onRetry={refresh}
        />

        <TopProductsTable
          rows={dashboard?.top_products_week ?? []}
          loading={dashboardPending}
          error={dashboardError}
          onRetry={refresh}
        />

        <RecentSalesList
          sales={dashboard?.recent_sales ?? []}
          loading={dashboardPending}
          error={dashboardError}
          onRetry={refresh}
        />

        <CashFlowChart
          report={financial}
          loading={financialPending}
          error={financialError}
          onRetry={refresh}
        />
      </div>
    </>
  );
}
