/* Authentication store: session user and pharmacy, token wiring, silent refresh bootstrap, the
   localStorage snapshot and the branch list with switching and archiving. */
import { create } from "zustand";
import {
  ApiError,
  authApi,
  businessApi,
  getAccessToken,
  setAccessToken,
  setUnauthorizedHandler,
} from "@/lib/api";
import type { AccessibleStore, AuthUser, BusinessStore } from "@/lib/api";
import type { StoreInfo } from "@/lib/api/types";
import { ROLE_LABELS } from "@/lib/auth/roles";

export interface AuthStoreSnapshot {
  user: AuthUser;
  store: StoreInfo | null;
}

export type ArchiveSessionFailure = "no_primary" | "switch_failed";

export class ArchiveSessionError extends Error {
  readonly failure: ArchiveSessionFailure;

  constructor(failure: ArchiveSessionFailure, cause?: unknown) {
    super(failure, cause === undefined ? undefined : { cause });
    this.name = "ArchiveSessionError";
    this.failure = failure;
  }
}

export interface AuthState {
  user: AuthUser | null;
  store: StoreInfo | null;
  stores: AccessibleStore[];
  archivedStores: BusinessStore[];
  switchingStoreId: string | null;
  status: "loading" | "authenticated" | "anonymous";
  error: string | null;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  bootstrap(): Promise<void>;
  loadStores(): Promise<void>;
  switchStore(storeId: string): Promise<void>;
  archiveStore(storeId: string): Promise<void>;
  clearError(): void;
}

const AUTH_STORAGE_KEY = "farmacy.auth";
const LOGIN_FALLBACK_ERROR = "No se pudo iniciar sesión. Revisa tus datos e intenta de nuevo.";

function hasStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) return false;
  const { role } = value as { role?: unknown };
  return typeof role === "string" && role in ROLE_LABELS;
}

function isStoreInfo(value: unknown): value is StoreInfo {
  if (typeof value !== "object" || value === null) return false;
  const { id, name } = value as { id?: unknown; name?: unknown };
  return typeof id === "string" && typeof name === "string";
}

function readSnapshot(): AuthStoreSnapshot | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { user, store } = parsed as { user?: unknown; store?: unknown };
    if (!isAuthUser(user)) return null;
    return { user, store: isStoreInfo(store) ? store : null };
  } catch {
    return null;
  }
}

function writeSnapshot(snapshot: AuthStoreSnapshot): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    return;
  }
}

function clearSnapshot(): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    return;
  }
}

const initialSnapshot = readSnapshot();

let bootstrapRequested = false;

type SetAuthState = (partial: Partial<AuthState>) => void;

function adoptSession(set: SetAuthState, response: AuthStoreSnapshot & { accessToken: string }): void {
  setAccessToken(response.accessToken);
  writeSnapshot({ user: response.user, store: response.store });
  set({
    user: response.user,
    store: response.store,
    status: "authenticated",
    error: null,
  });
}

async function fetchStores(set: SetAuthState): Promise<AccessibleStore[]> {
  const listed = await businessApi.stores(true);
  const live = listed.filter((entry) => entry.is_archived !== true);
  set({
    stores: live,
    archivedStores: listed.filter((entry) => entry.is_archived === true),
  });
  return live;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: initialSnapshot?.user ?? null,
  store: initialSnapshot?.store ?? null,
  stores: [],
  archivedStores: [],
  switchingStoreId: null,
  status: "loading",
  error: null,

  clearError: () => set({ error: null }),

  login: async (email, password) => {
    set({ error: null });
    try {
      const response = await authApi.login({ email, password });
      adoptSession(set, response);
    } catch (error) {
      set({ error: error instanceof ApiError ? error.message : LOGIN_FALLBACK_ERROR });
    }
  },

  logout: async () => {
    await authApi.logout().catch(() => undefined);
    setAccessToken(null);
    clearSnapshot();
    set({
      user: null,
      store: null,
      stores: [],
      archivedStores: [],
      switchingStoreId: null,
      status: "anonymous",
      error: null,
    });
  },

  bootstrap: async () => {
    if (bootstrapRequested) return;
    bootstrapRequested = true;
    try {
      const response = await authApi.refresh();
      adoptSession(set, response);
    } catch {
      setAccessToken(null);
      clearSnapshot();
      set({
        user: null,
        store: null,
        stores: [],
        archivedStores: [],
        switchingStoreId: null,
        status: "anonymous",
        error: null,
      });
    }
  },

  loadStores: async () => {
    if (!getAccessToken()) {
      set({ stores: [], archivedStores: [] });
      return;
    }
    try {
      await fetchStores(set);
    } catch (error) {
      console.warn("[Auth] No se pudieron cargar las sucursales:", error);
    }
  },

  switchStore: async (storeId) => {
    if (get().switchingStoreId !== null) return;
    const activeStoreId = get().store?.id ?? null;
    if (storeId.length === 0 || storeId === activeStoreId) return;
    set({ switchingStoreId: storeId });
    try {
      const response = await businessApi.switchStore({ store_id: storeId });
      adoptSession(set, response);
      set({ switchingStoreId: null });
    } catch (error) {
      set({ switchingStoreId: null });
      throw error;
    }
  },

  archiveStore: async (storeId) => {
    const wasActive = get().store?.id === storeId;
    await businessApi.archiveStore(storeId);
    const live = await fetchStores(set);
    if (!wasActive) return;
    const primary = live.find((entry) => entry.is_primary);
    if (primary === undefined) throw new ArchiveSessionError("no_primary");
    try {
      await get().switchStore(primary.id);
    } catch (error) {
      throw new ArchiveSessionError("switch_failed", error);
    }
  },
}));

setUnauthorizedHandler(() => {
  setAccessToken(null);
  clearSnapshot();
  useAuthStore.setState({
    user: null,
    store: null,
    stores: [],
    archivedStores: [],
    switchingStoreId: null,
    status: "anonymous",
    error: null,
  });
});
