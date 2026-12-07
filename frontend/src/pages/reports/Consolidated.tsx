/* Consolidated report page: the analysis period shared by every branch and the business report
   load, with a refused or failed request turned into a plain explanation. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, businessApi } from "@/lib/api";
import type { ConsolidatedReport as ConsolidatedReportData } from "@/lib/api";
import { PageTitle } from "@/components/ui";
import { ConsolidatedReport } from "@/components/reports/ConsolidatedReport";
import { RangeControls } from "@/components/reports/RangeControls";
import { formatRangeDate, matchPreset, presetRange } from "@/components/reports/dateRange";
import type { DateRange, RangePresetId } from "@/components/reports/dateRange";
import styles from "./Reports.module.css";

const FORBIDDEN_ERROR = "Solo quien administra la sucursal principal puede ver el consolidado.";
const LOAD_ERROR = "No se pudo cargar el consolidado del negocio";

export function Consolidated() {
  const [range, setRange] = useState<DateRange>(() => presetRange("30d"));
  const [reloadToken, setReloadToken] = useState(0);
  const [report, setReport] = useState<ConsolidatedReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const rangeReady = range.from.length > 0 && range.to.length > 0 && range.from <= range.to;

  useEffect(() => {
    if (!rangeReady) {
      setReport(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    businessApi
      .consolidatedReport({ start_date: range.from, end_date: range.to })
      .then((result) => {
        if (!cancelled) setReport(result);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setReport(null);
        setError(
          cause instanceof ApiError && cause.status === 403
            ? FORBIDDEN_ERROR
            : cause instanceof ApiError
              ? cause.message
              : LOAD_ERROR,
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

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

  const retry = useCallback(() => setReloadToken((token) => token + 1), []);

  const periodLabel =
    rangeReady
      ? `del ${formatRangeDate(range.from)} al ${formatRangeDate(range.to)}`
      : "sin período definido";

  return (
    <>
      <PageTitle
        eyebrow="Análisis"
        title="Consolidado"
        subtitle={`Ventas, gastos y operaciones de todas las sucursales del negocio ${periodLabel}.`}
        actions={
          <RangeControls
            from={range.from}
            to={range.to}
            activePreset={matchPreset(range)}
            onFromChange={setFrom}
            onToChange={setTo}
            onPresetChange={applyPreset}
          />
        }
      />

      <div className={styles.stack}>
        <ConsolidatedReport
          from={range.from}
          to={range.to}
          report={report}
          loading={loading}
          error={error}
          onRetry={retry}
        />
      </div>
    </>
  );
}
