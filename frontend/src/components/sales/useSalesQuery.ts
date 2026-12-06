/* Sales history state: date range and filters, page-driven fetching of the sale
   list and the aggregated totals report for the selected range. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, salesApi } from "@/lib/api";
import type { Paginated, PaymentMethod, Sale, SaleReport, SaleStatus } from "@/lib/api";

export const PAGE_LIMIT = 10;

const LOAD_ERROR = "No se pudieron cargar las ventas";
const REPORT_ERROR = "No se pudo calcular el resumen del rango";

export interface SalesQueryState {
  items: Sale[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  from: string;
  to: string;
  paymentMethod: PaymentMethod | undefined;
  status: SaleStatus | undefined;
  report: SaleReport | null;
  reportLoading: boolean;
  reportError: string | null;
  setFrom(value: string): void;
  setTo(value: string): void;
  setPaymentMethod(value: PaymentMethod | undefined): void;
  setStatus(value: SaleStatus | undefined): void;
  setPage(value: number): void;
  resetFilters(): void;
  refresh(): void;
}

const INITIAL_META: Paginated<Sale>["meta"] = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

function toDateInput(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayDateInput(): string {
  return toDateInput(new Date());
}

export function useSalesQuery(): SalesQueryState {
  const [from, setFromValue] = useState(todayDateInput);
  const [to, setToValue] = useState(todayDateInput);
  const [paymentMethod, setPaymentMethodValue] = useState<PaymentMethod | undefined>(undefined);
  const [status, setStatusValue] = useState<SaleStatus | undefined>(undefined);
  const [page, setPageValue] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [items, setItems] = useState<Sale[]>([]);
  const [meta, setMeta] = useState<Paginated<Sale>["meta"]>(INITIAL_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<SaleReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const rangeReady = from.length > 0 && to.length > 0 && from <= to;

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    salesApi
      .list({
        from: from.length > 0 ? from : undefined,
        to: to.length > 0 ? to : undefined,
        payment_method: paymentMethod,
        status,
        page,
        limit: PAGE_LIMIT,
      })
      .then((result) => {
        if (cancelled) return;
        setItems(result.data);
        setMeta(result.meta);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setItems([]);
        setError(cause instanceof ApiError ? cause.message : LOAD_ERROR);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [from, to, paymentMethod, status, page, reloadToken]);

  useEffect(() => {
    if (!rangeReady) {
      setReport(null);
      setReportError(null);
      setReportLoading(false);
      return;
    }

    let cancelled = false;

    setReportLoading(true);
    setReportError(null);

    salesApi
      .report({ from, to })
      .then((result) => {
        if (!cancelled) setReport(result);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setReport(null);
        setReportError(cause instanceof ApiError ? cause.message : REPORT_ERROR);
      })
      .finally(() => {
        if (!cancelled) setReportLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [from, to, rangeReady, reloadToken]);

  const setFrom = useCallback((value: string) => {
    setFromValue(value);
    setPageValue(1);
  }, []);

  const setTo = useCallback((value: string) => {
    setToValue(value);
    setPageValue(1);
  }, []);

  const setPaymentMethod = useCallback((value: PaymentMethod | undefined) => {
    setPaymentMethodValue(value);
    setPageValue(1);
  }, []);

  const setStatus = useCallback((value: SaleStatus | undefined) => {
    setStatusValue(value);
    setPageValue(1);
  }, []);

  const setPage = useCallback((value: number) => setPageValue(value), []);

  const resetFilters = useCallback(() => {
    setFromValue(todayDateInput());
    setToValue(todayDateInput());
    setPaymentMethodValue(undefined);
    setStatusValue(undefined);
    setPageValue(1);
  }, []);

  const refresh = useCallback(() => setReloadToken((token) => token + 1), []);

  return {
    items,
    loading,
    error,
    page: meta.page,
    limit: meta.limit,
    total: meta.total,
    totalPages: meta.totalPages,
    from,
    to,
    paymentMethod,
    status,
    report,
    reportLoading,
    reportError,
    setFrom,
    setTo,
    setPaymentMethod,
    setStatus,
    setPage,
    resetFilters,
    refresh,
  };
}
