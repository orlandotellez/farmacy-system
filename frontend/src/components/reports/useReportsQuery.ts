/* Reports screen state: the shared date range plus the parallel dashboard and
   financial fetches, each keeping its own loading and error channel. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, reportsApi } from "@/lib/api";
import type { DashboardReports, FinancialReport } from "@/lib/api";
import { matchPreset, presetRange } from "./dateRange";
import type { DateRange, RangePresetId } from "./dateRange";

const DASHBOARD_ERROR = "No se pudo cargar el resumen del negocio";
const FINANCIAL_ERROR = "No se pudo calcular el reporte financiero";

export interface ReportsQueryState {
  from: string;
  to: string;
  activePreset: RangePresetId | null;
  dashboard: DashboardReports | null;
  dashboardLoading: boolean;
  dashboardError: string | null;
  financial: FinancialReport | null;
  financialLoading: boolean;
  financialError: string | null;
  setFrom(value: string): void;
  setTo(value: string): void;
  applyPreset(preset: RangePresetId): void;
  refresh(): void;
}

export function useReportsQuery(): ReportsQueryState {
  const [range, setRange] = useState<DateRange>(() => presetRange("30d"));
  const [reloadToken, setReloadToken] = useState(0);
  const [dashboard, setDashboard] = useState<DashboardReports | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [financial, setFinancial] = useState<FinancialReport | null>(null);
  const [financialLoading, setFinancialLoading] = useState(true);
  const [financialError, setFinancialError] = useState<string | null>(null);

  const rangeReady = range.from.length > 0 && range.to.length > 0 && range.from <= range.to;

  useEffect(() => {
    let cancelled = false;

    setDashboardLoading(true);
    setDashboardError(null);
    reportsApi
      .dashboard()
      .then((result) => {
        if (!cancelled) setDashboard(result);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setDashboard(null);
        setDashboardError(cause instanceof ApiError ? cause.message : DASHBOARD_ERROR);
      })
      .finally(() => {
        if (!cancelled) setDashboardLoading(false);
      });

    if (rangeReady) {
      setFinancialLoading(true);
      setFinancialError(null);
      reportsApi
        .financial({ from: range.from, to: range.to })
        .then((result) => {
          if (!cancelled) setFinancial(result);
        })
        .catch((cause: unknown) => {
          if (cancelled) return;
          setFinancial(null);
          setFinancialError(cause instanceof ApiError ? cause.message : FINANCIAL_ERROR);
        })
        .finally(() => {
          if (!cancelled) setFinancialLoading(false);
        });
    } else {
      setFinancial(null);
      setFinancialError(null);
      setFinancialLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [range.from, range.to, rangeReady, reloadToken]);

  const setFrom = useCallback((value: string) => {
    setRange((current) => ({ ...current, from: value }));
  }, []);

  const setTo = useCallback((value: string) => {
    setRange((current) => ({ ...current, to: value }));
  }, []);

  const applyPreset = useCallback((preset: RangePresetId) => {
    setRange(presetRange(preset));
  }, []);

  const refresh = useCallback(() => setReloadToken((token) => token + 1), []);

  return {
    from: range.from,
    to: range.to,
    activePreset: matchPreset(range),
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
  };
}
