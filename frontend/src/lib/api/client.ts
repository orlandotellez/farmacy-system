/* HTTP client for the pharmacy API: base URL resolution, bearer token state,
   one-shot refresh on 401, query serialization and error normalization. */

const DEFAULT_BASE_URL = "http://localhost:3001/api/v1";

type QueryValue = string | number | boolean | undefined | null;

const STATUS_MESSAGES: Record<number, string> = {
  400: "Solicitud inválida",
  401: "No autorizado",
  403: "Acceso denegado",
  404: "No encontrado",
  405: "Método no permitido",
  408: "Tiempo de espera agotado",
  409: "Conflicto",
  413: "Solicitud demasiado grande",
  415: "Tipo de contenido no soportado",
  422: "Entidad no procesable",
  429: "Demasiadas solicitudes",
  500: "Error interno del servidor",
  502: "Servicio no disponible",
  503: "Servicio no disponible",
};

function resolveBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL;
  const base =
    typeof configured === "string" && configured.length > 0 ? configured : DEFAULT_BASE_URL;
  return base.endsWith("/") ? base.slice(0, -1) : base;
}

export const API_BASE_URL: string = resolveBaseUrl();

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }

  static isApiError(error: unknown): error is ApiError {
    return error instanceof ApiError;
  }
}

export interface Paginated<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type PaginationQuery = {
  search?: string;
  page?: number;
  limit?: number;
};

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  skipAuthRetry?: boolean;
}

let accessToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalized}`;

  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.append(key, String(value));
  }

  const serialized = params.toString();
  return serialized.length > 0 ? `${url}?${serialized}` : url;
}

async function parseJsonBody<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (text.length === 0) return undefined as T;
  return JSON.parse(text) as T;
}

async function toApiError(response: Response): Promise<ApiError> {
  const fallback = STATUS_MESSAGES[response.status] ?? "Ocurrió un error inesperado";
  let message = fallback;
  let code: string | undefined;

  try {
    const text = await response.text();
    if (text.length > 0) {
      const payload: unknown = JSON.parse(text);
      if (typeof payload === "object" && payload !== null) {
        if (
          "message" in payload &&
          typeof payload.message === "string" &&
          payload.message.length > 0
        ) {
          message = payload.message;
        }
        if ("code" in payload && typeof payload.code === "string" && payload.code.length > 0) {
          code = payload.code;
        }
      }
    }
  } catch {
    message = fallback;
  }

  return new ApiError(message, response.status, code);
}

function sendRequest(path: string, options: RequestOptions): Promise<Response> {
  const headers = new Headers({ Accept: "application/json" });
  let body: BodyInit | undefined;

  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  return fetch(buildUrl(path, options.query), {
    method: options.method ?? "GET",
    credentials: "include",
    headers,
    body,
    signal: options.signal,
  });
}

async function requestRefreshToken(): Promise<string | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: "{}",
    });

    if (!response.ok) return null;

    const payload = await parseJsonBody<{ accessToken?: string } | undefined>(response);
    const token = payload?.accessToken;
    return typeof token === "string" && token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = requestRefreshToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function rejectUnauthorized(): void {
  accessToken = null;
  unauthorizedHandler?.();
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await sendRequest(path, options);

  if (response.status === 401 && !options.skipAuthRetry) {
    const refreshed = await refreshAccessToken();

    if (refreshed) {
      accessToken = refreshed;
      const retried = await sendRequest(path, { ...options, skipAuthRetry: true });

      if (retried.status === 401) {
        rejectUnauthorized();
        throw await toApiError(retried);
      }

      if (!retried.ok) throw await toApiError(retried);
      return parseJsonBody<T>(retried);
    }

    rejectUnauthorized();
  }

  if (!response.ok) throw await toApiError(response);

  return parseJsonBody<T>(response);
}
