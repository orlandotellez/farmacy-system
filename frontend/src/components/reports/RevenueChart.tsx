/* Revenue trend card: the takings inside the selected range as a token-styled
   area chart, with its own loading, error and empty states. */

import { TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardBody, CardHeader, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { formatCurrency } from "@/lib/utils/format";
import {
  AXIS_TICK,
  CURSOR_LINE,
  GRID_STROKE,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
  compactAxis,
  currencyTooltip,
} from "./chartTheme";
import type { TrendPoint } from "./reportsData";
import styles from "./reportsCards.module.css";

export interface RevenueChartProps {
  points: TrendPoint[];
  loading: boolean;
  error: string | null;
  onRetry(): void;
}

export function RevenueChart({ points, loading, error, onRetry }: RevenueChartProps) {
  const total = points.reduce((sum, point) => sum + point.revenue, 0);

  return (
    <Card>
      <CardHeader>
        <h2 className={styles.title}>Ingresos en el tiempo</h2>
        <span className={styles.meta}>
          {loading ? "Calculando el período…" : `${formatCurrency(total)} en el período`}
        </span>
      </CardHeader>
      <CardBody>
        {loading ? (
          <div className={styles.skeletonStack} aria-hidden="true">
            <Skeleton height="0.75rem" width="28%" />
            <Skeleton height="240px" radius="var(--radius-lg)" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={onRetry} />
        ) : points.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="Sin ingresos en el período"
            message="El rango elegido no tiene ventas registradas. Probá con otro período o ampliá las fechas."
          />
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="reports-revenue-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--rx-soft)" />
                  <stop offset="100%" stopColor="var(--rx-soft)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={GRID_STROKE} vertical={false} />
              <XAxis
                dataKey="label"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={64}
                tickFormatter={compactAxis}
              />
              <Tooltip
                cursor={CURSOR_LINE}
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                itemStyle={TOOLTIP_ITEM_STYLE}
                formatter={currencyTooltip}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Ingresos"
                stroke="var(--primary)"
                strokeWidth={2}
                fill="url(#reports-revenue-fill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardBody>
    </Card>
  );
}
