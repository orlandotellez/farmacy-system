/* Catalogue list state: debounced search, flag filters, page-driven fetching
   against the medicines API and a manual refresh trigger. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, medicinesApi } from "@/lib/api";
import type { Medicine, MedicineQuery, Paginated } from "@/lib/api";

export const PAGE_LIMIT = 10;

const SEARCH_DEBOUNCE_MS = 250;
const LOAD_ERROR = "No se pudieron cargar los medicamentos";

export interface MedicinesQueryState {
  items: Medicine[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  search: string;
  active: boolean | undefined;
  requiresPrescription: boolean | undefined;
  setSearch(value: string): void;
  setActive(value: boolean | undefined): void;
  setRequiresPrescription(value: boolean | undefined): void;
  resetFilters(): void;
  setPage(value: number): void;
  refresh(): void;
}

const INITIAL_META: Paginated<Medicine>["meta"] = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

export function useMedicinesQuery(): MedicinesQueryState {
  const [search, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [active, setActiveFilter] = useState<boolean | undefined>(undefined);
  const [requiresPrescription, setRequiresPrescriptionFilter] = useState<boolean | undefined>(undefined);
  const [page, setPageValue] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [items, setItems] = useState<Medicine[]>([]);
  const [meta, setMeta] = useState<Paginated<Medicine>["meta"]>(INITIAL_META);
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
    const query: MedicineQuery = {
      search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
      page,
      limit: PAGE_LIMIT,
      active,
      requires_prescription: requiresPrescription,
    };

    setLoading(true);
    setError(null);

    medicinesApi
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
  }, [debouncedSearch, active, requiresPrescription, page, reloadToken]);

  const setSearch = useCallback((value: string) => setSearchValue(value), []);

  const setActive = useCallback((value: boolean | undefined) => {
    setActiveFilter(value);
    setPageValue(1);
  }, []);

  const setRequiresPrescription = useCallback((value: boolean | undefined) => {
    setRequiresPrescriptionFilter(value);
    setPageValue(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchValue("");
    setActiveFilter(undefined);
    setRequiresPrescriptionFilter(undefined);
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
    active,
    requiresPrescription,
    setSearch,
    setActive,
    setRequiresPrescription,
    resetFilters,
    setPage,
    refresh,
  };
}
