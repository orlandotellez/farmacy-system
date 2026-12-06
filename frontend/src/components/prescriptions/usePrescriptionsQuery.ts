/* Prescriptions list state: debounced search, status filter, page-driven
   fetching against the prescriptions API and a manual refresh trigger. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, prescriptionsApi } from "@/lib/api";
import type { Paginated, Prescription, PrescriptionQuery, PrescriptionStatus } from "@/lib/api";

export const PAGE_LIMIT = 10;

const SEARCH_DEBOUNCE_MS = 250;
const LOAD_ERROR = "No se pudieron cargar las recetas";

export interface PrescriptionsQueryState {
  items: Prescription[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  search: string;
  status: PrescriptionStatus | undefined;
  setSearch(value: string): void;
  setStatus(value: PrescriptionStatus | undefined): void;
  setPage(value: number): void;
  resetFilters(): void;
  refresh(): void;
}

const INITIAL_META: Paginated<Prescription>["meta"] = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

export function usePrescriptionsQuery(): PrescriptionsQueryState {
  const [search, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatusFilter] = useState<PrescriptionStatus | undefined>(undefined);
  const [page, setPageValue] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [items, setItems] = useState<Prescription[]>([]);
  const [meta, setMeta] = useState<Paginated<Prescription>["meta"]>(INITIAL_META);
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
    const query: PrescriptionQuery = {
      search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
      page,
      limit: PAGE_LIMIT,
      status,
    };

    setLoading(true);
    setError(null);

    prescriptionsApi
      .list(query)
      .then((result) => {
        if (cancelled) return;
        setItems(result.data);
        setMeta(result.meta);
        if (result.data.length === 0 && page > 1 && page > result.meta.totalPages) {
          setPageValue(Math.max(result.meta.totalPages, 1));
        }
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
  }, [debouncedSearch, status, page, reloadToken]);

  const setSearch = useCallback((value: string) => setSearchValue(value), []);

  const setStatus = useCallback((value: PrescriptionStatus | undefined) => {
    setStatusFilter(value);
    setPageValue(1);
  }, []);

  const setPage = useCallback((value: number) => setPageValue(value), []);

  const resetFilters = useCallback(() => {
    setSearchValue("");
    setStatusFilter(undefined);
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
