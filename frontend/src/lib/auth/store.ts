/* Authentication store: session user and pharmacy, token wiring, silent refresh bootstrap and the localStorage snapshot. */
import { create } from "zustand";
import { ApiError, authApi, setAccessToken, setUnauthorizedHandler } from "@/lib/api";
import type { AuthUser } from "@/lib/api";
import type { StoreInfo } from "@/lib/api/types";
import { ROLE_LABELS } from "@/lib/auth/roles";

export interface AuthStoreSnapshot {
  user: AuthUser;
  store: StoreInfo | null;
}

export interface AuthState {
  user: AuthUser | null;
  store: StoreInfo | null;
  status: "loading" | "authenticated" | "anonymous";
  error: string | null;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  bootstrap(): Promise<void>;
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

export const useAuthStore = create<AuthState>()((set) => ({
  user: initialSnapshot?.user ?? null,
  store: initialSnapshot?.store ?? null,
  status: "loading",
  error: null,

  clearError: () => set({ error: null }),

  login: async (email, password) => {
    set({ error: null });
    try {
      const response = await authApi.login({ email, password });
      setAccessToken(response.accessToken);
      writeSnapshot({ user: response.user, store: response.store });
      set({ user: response.user, store: response.store, status: "authenticated", error: null });
    } catch (error) {
      set({ error: error instanceof ApiError ? error.message : LOGIN_FALLBACK_ERROR });
    }
  },

  logout: async () => {
    await authApi.logout().catch(() => undefined);
    setAccessToken(null);
    clearSnapshot();
    set({ user: null, store: null, status: "anonymous", error: null });
  },

  bootstrap: async () => {
    if (bootstrapRequested) return;
    bootstrapRequested = true;
    try {
      const response = await authApi.refresh();
      setAccessToken(response.accessToken);
      writeSnapshot({ user: response.user, store: response.store });
      set({ user: response.user, store: response.store, status: "authenticated", error: null });
    } catch {
      setAccessToken(null);
      clearSnapshot();
      set({ user: null, store: null, status: "anonymous", error: null });
    }
  },
}));

setUnauthorizedHandler(() => {
  setAccessToken(null);
  clearSnapshot();
  useAuthStore.setState({ user: null, store: null, status: "anonymous", error: null });
});
