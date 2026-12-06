/* Batch list state: debounced search, page and scope (all, expiring, expired)
   driven fetching against the batch inventory API. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, batchesApi } from "@/lib/api";
import type { Batch, BatchQuery, Paginated } from "@/lib/api";

export type BatchScope = "all" | "expiring" | "expired";

export const BATCH_PAGE_LIMIT = 10;

const SEARCH_DEBOUNCE_MS = 250;
const LOAD_ERROR = "No se pudieron cargar los lotes";

export interface BatchesQueryState {
  items: Batch[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  search: string;
  setSearch(value: string): void;
  setPage(value: number): void;
  refresh(): void;
}

const INITIAL_META: Paginated<Batch>["meta"] = {
  page: 1,
  limit: BATCH_PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

function fetchScope(scope: BatchScope, query: BatchQuery): Promise<Paginated<Batch>> {
  if (scope === "expiring") return batchesApi.expiring(query);
  if (scope === "expired") return batchesApi.expired(query);
  return batchesApi.list(query);
}

export function useBatchesQuery(scope: BatchScope, reloadToken = 0): BatchesQueryState {
  const [search, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPageValue] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [items, setItems] = useState<Batch[]>([]);
  const [meta, setMeta] = useState<Paginated<Batch>["meta"]>(INITIAL_META);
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
    const query: BatchQuery = {
      search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
      page,
      limit: BATCH_PAGE_LIMIT,
    };

    setLoading(true);
    setError(null);

    fetchScope(scope, query)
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
  }, [scope, debouncedSearch, page, reloadKey, reloadToken]);

  const setSearch = useCallback((value: string) => setSearchValue(value), []);
  const setPage = useCallback((value: number) => setPageValue(value), []);
  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  return {
    items,
    loading,
    error,
    page: meta.page,
    limit: meta.limit,
    total: meta.total,
    totalPages: meta.totalPages,
    search,
    setSearch,
    setPage,
    refresh,
  };
}
