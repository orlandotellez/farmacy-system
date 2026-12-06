/* Category list state: debounced search, page-driven fetching against the
   categories API and a manual refresh trigger. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, categoriesApi } from "@/lib/api";
import type { Category, CategoryQuery, Paginated } from "@/lib/api";

export const PAGE_LIMIT = 10;

const SEARCH_DEBOUNCE_MS = 250;
const LOAD_ERROR = "No se pudieron cargar las categorías";

export interface CategoriesQueryState {
  items: Category[];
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

const INITIAL_META: Paginated<Category>["meta"] = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

export function useCategoriesQuery(): CategoriesQueryState {
  const [search, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPageValue] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [items, setItems] = useState<Category[]>([]);
  const [meta, setMeta] = useState<Paginated<Category>["meta"]>(INITIAL_META);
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
    const query: CategoryQuery = {
      search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
      page,
      limit: PAGE_LIMIT,
    };

    setLoading(true);
    setError(null);

    categoriesApi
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
  }, [debouncedSearch, page, reloadToken]);

  const setSearch = useCallback((value: string) => setSearchValue(value), []);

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
    setSearch,
    setPage,
    refresh,
  };
}
