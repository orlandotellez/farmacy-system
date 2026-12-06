/* Derived report data: the revenue trend clipped to the selected range, its
   total, and the payment rows with their proportional bar widths. */

import { paymentMethodLabel } from "@/components/pos/SaleSummary";
import type { DashboardReports, PaymentMethod } from "@/lib/api";
import type { DateRange } from "./dateRange";
import { shortPeriodLabel } from "./dateRange";

export interface TrendPoint {
  period: string;
  label: string;
  revenue: number;
}

export interface PaymentRow {
  method: string;
  label: string;
  count: number;
  total: number;
  width: number;
}

export function methodLabel(method: string): string {
  return paymentMethodLabel(method as PaymentMethod);
}

export function trendPoints(dashboard: DashboardReports | null, range: DateRange): TrendPoint[] {
  if (!dashboard) return [];
  return dashboard.revenue_30d
    .filter((point) => point.period >= range.from && point.period <= range.to)
    .map((point) => ({
      period: point.period,
      label: shortPeriodLabel(point.period),
      revenue: point.revenue,
    }));
}

export function revenueInRange(points: TrendPoint[]): number {
  return points.reduce((sum, point) => sum + point.revenue, 0);
}

export function paymentRows(dashboard: DashboardReports | null): PaymentRow[] {
  if (!dashboard) return [];

  const rows = dashboard.sales_by_payment.map((entry) => ({
    method: entry.method,
    label: methodLabel(entry.method),
    count: entry.count,
    total: entry.total,
  }));
  const peak = rows.reduce((max, row) => Math.max(max, row.total), 0);

  return rows
    .sort((left, right) => right.total - left.total)
    .map((row) => ({
      ...row,
      width: peak > 0 ? Math.max(2, Math.round((row.total / peak) * 100)) : 0,
    }));
}
