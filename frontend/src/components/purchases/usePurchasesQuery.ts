/* Purchase list state: debounced search, status filter, page-driven fetching
   against the purchases API and a manual refresh trigger. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, purchasesApi } from "@/lib/api";
import type { Paginated, Purchase, PurchaseQuery, PurchaseStatus } from "@/lib/api";

export const PURCHASE_PAGE_LIMIT = 10;

const SEARCH_DEBOUNCE_MS = 250;
const LOAD_ERROR = "No se pudieron cargar las órdenes de compra";

export interface PurchasesQueryState {
  items: Purchase[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  search: string;
  status: PurchaseStatus | "";
  setSearch(value: string): void;
  setStatus(value: PurchaseStatus | ""): void;
  setPage(value: number): void;
  resetFilters(): void;
  refresh(): void;
}

const INITIAL_META: Paginated<Purchase>["meta"] = {
  page: 1,
  limit: PURCHASE_PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

export function usePurchasesQuery(): PurchasesQueryState {
  const [search, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatusValue] = useState<PurchaseStatus | "">("");
  const [page, setPageValue] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [items, setItems] = useState<Purchase[]>([]);
  const [meta, setMeta] = useState<Paginated<Purchase>["meta"]>(INITIAL_META);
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
    const query: PurchaseQuery = {
      search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
      status: status === "" ? undefined : status,
      page,
      limit: PURCHASE_PAGE_LIMIT,
    };

    setLoading(true);
    setError(null);

    purchasesApi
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

  const setStatus = useCallback((value: PurchaseStatus | "") => {
    setStatusValue(value);
    setPageValue(1);
  }, []);

  const setPage = useCallback((value: number) => setPageValue(value), []);

  const resetFilters = useCallback(() => {
    setSearchValue("");
    setStatusValue("");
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
