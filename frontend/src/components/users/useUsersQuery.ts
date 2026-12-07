/* Staff list state: debounced search, role filter, page-driven fetching against
   the users API and a manual refresh trigger. */

import { useCallback, useEffect, useState } from "react";
import { ApiError, usersApi } from "@/lib/api";
import type { Paginated, Role, User, UserQuery } from "@/lib/api";

export const USERS_PAGE_LIMIT = 10;

const SEARCH_DEBOUNCE_MS = 250;
const LOAD_ERROR = "No se pudieron cargar los usuarios";

export interface UsersQueryState {
  items: User[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  search: string;
  role: Role | undefined;
  setSearch(value: string): void;
  setRole(value: Role | undefined): void;
  setPage(value: number): void;
  resetFilters(): void;
  refresh(): void;
}

const INITIAL_META: Paginated<User>["meta"] = {
  page: 1,
  limit: USERS_PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

export function useUsersQuery(): UsersQueryState {
  const [search, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRoleFilter] = useState<Role | undefined>(undefined);
  const [page, setPageValue] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [items, setItems] = useState<User[]>([]);
  const [meta, setMeta] = useState<Paginated<User>["meta"]>(INITIAL_META);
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
    const query: UserQuery = {
      search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
      page,
      limit: USERS_PAGE_LIMIT,
      role,
    };

    setLoading(true);
    setError(null);

    usersApi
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
  }, [debouncedSearch, role, page, reloadToken]);

  const setSearch = useCallback((value: string) => setSearchValue(value), []);

  const setRole = useCallback((value: Role | undefined) => {
    setRoleFilter(value);
    setPageValue(1);
  }, []);

  const setPage = useCallback((value: number) => setPageValue(value), []);

  const resetFilters = useCallback(() => {
    setSearchValue("");
    setRoleFilter(undefined);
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
    role,
    setSearch,
    setRole,
    setPage,
    resetFilters,
    refresh,
  };
}
