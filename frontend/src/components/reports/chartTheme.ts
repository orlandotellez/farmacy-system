/* Shared recharts props: the token-backed grid, axis and tooltip styling every
   chart on the reports screen reuses, plus its axis and tooltip formatters. */

import type { CSSProperties } from "react";
import type { TooltipValueType } from "recharts";
import { formatCurrency, formatNumber } from "@/lib/utils/format";

export const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 11 };

export const GRID_STROKE = "var(--border)";

export const CURSOR_LINE = { stroke: "var(--border-strong)", strokeWidth: 1 };

export const TOOLTIP_STYLE: CSSProperties = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-lg)",
  color: "var(--popover-foreground)",
  fontSize: 12,
  padding: "8px 12px",
};

export const TOOLTIP_LABEL_STYLE: CSSProperties = {
  color: "var(--muted-foreground)",
  fontSize: 11,
  marginBottom: 4,
};

export const TOOLTIP_ITEM_STYLE: CSSProperties = {
  color: "var(--foreground)",
  fontSize: 12,
};

export function compactAxis(value: number): string {
  return formatNumber(value, undefined, { maximumFractionDigits: 0 });
}

export function currencyTooltip(value: TooltipValueType | undefined): string {
  return typeof value === "number" ? formatCurrency(value) : "";
}
