/* Supplier list state: debounced search, active-state filter, page-driven
   fetching against the suppliers API and a manual refresh trigger. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, suppliersApi } from "@/lib/api";
import type { Paginated, Supplier, SupplierQuery } from "@/lib/api";

export const PAGE_LIMIT = 10;

const SEARCH_DEBOUNCE_MS = 250;
const LOAD_ERROR = "No se pudieron cargar los proveedores";

export interface SuppliersQueryState {
  items: Supplier[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  search: string;
  isActive: boolean | undefined;
  setSearch(value: string): void;
  setIsActive(value: boolean | undefined): void;
  resetFilters(): void;
  setPage(value: number): void;
  refresh(): void;
}

const INITIAL_META: Paginated<Supplier>["meta"] = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

export function useSuppliersQuery(): SuppliersQueryState {
  const [search, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isActive, setIsActiveFilter] = useState<boolean | undefined>(undefined);
  const [page, setPageValue] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [items, setItems] = useState<Supplier[]>([]);
  const [meta, setMeta] = useState<Paginated<Supplier>["meta"]>(INITIAL_META);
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
    const query: SupplierQuery = {
      search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
      page,
      limit: PAGE_LIMIT,
      is_active: isActive,
    };

    setLoading(true);
    setError(null);

    suppliersApi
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
  }, [debouncedSearch, isActive, page, reloadToken]);

  const setSearch = useCallback((value: string) => setSearchValue(value), []);

  const setIsActive = useCallback((value: boolean | undefined) => {
    setIsActiveFilter(value);
    setPageValue(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchValue("");
    setIsActiveFilter(undefined);
    setPageValue(1);
  }, []);

  const setPage = useCallback((value: number) => setPageValue(value), []);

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
    isActive,
    setSearch,
    setIsActive,
    resetFilters,
    setPage,
    refresh,
  };
}
