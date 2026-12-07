/* Invoice list state: debounced server-side search, status narrowing inside the
   fetched page, page-driven fetching and a manual refresh trigger. */

import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, invoicesApi } from "@/lib/api";
import type { Invoice, InvoiceStatus, Paginated } from "@/lib/api";

export const PAGE_LIMIT = 10;

const SEARCH_DEBOUNCE_MS = 250;
const LOAD_ERROR = "No se pudieron cargar las facturas";

export interface InvoicesQueryState {
  items: Invoice[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  search: string;
  status: InvoiceStatus | undefined;
  setSearch(value: string): void;
  setStatus(value: InvoiceStatus | undefined): void;
  setPage(value: number): void;
  resetFilters(): void;
  refresh(): void;
}

const INITIAL_META: Paginated<Invoice>["meta"] = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

export function useInvoicesQuery(): InvoicesQueryState {
  const [search, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatusValue] = useState<InvoiceStatus | undefined>(undefined);
  const [page, setPageValue] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [rows, setRows] = useState<Invoice[]>([]);
  const [meta, setMeta] = useState<Paginated<Invoice>["meta"]>(INITIAL_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPageValue(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    invoicesApi
      .list({
        search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
        page,
        limit: PAGE_LIMIT,
      })
      .then((result) => {
        if (cancelled) return;
        setRows(result.data);
        setMeta(result.meta);
        if (result.data.length === 0 && page > 1 && page > result.meta.totalPages) {
          setPageValue(Math.max(result.meta.totalPages, 1));
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setRows([]);
        setError(cause instanceof ApiError ? cause.message : LOAD_ERROR);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, page, reloadToken]);

  const items = useMemo(
    () => (status ? rows.filter((invoice) => invoice.status === status) : rows),
    [rows, status],
  );

  const setSearch = useCallback((value: string) => setSearchValue(value), []);

  const setStatus = useCallback((value: InvoiceStatus | undefined) => setStatusValue(value), []);

  const setPage = useCallback((value: number) => setPageValue(value), []);

  const resetFilters = useCallback(() => {
    setSearchValue("");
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
    search,
    status,
    setSearch,
    setStatus,
    setPage,
    resetFilters,
    refresh,
  };
}
