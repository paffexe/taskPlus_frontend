import { emitSessionEvent, getAccessToken, refreshAccessToken } from "@/shared/auth";
import { env } from "@/shared/config";

/**
 * NestJS error body: `message` is a string, or an array of strings for validation errors.
 * Some 409s also name the field that clashed (`field: "contacts.1.phone"`).
 */
type ErrorBody = {
  statusCode?: number;
  message?: string | string[];
  error?: string;
  field?: string;
};

/** Error thrown for any non-2xx response from the backend. */
export class ApiError extends Error {
  readonly messages: string[];

  constructor(
    public readonly status: number,
    public readonly body?: ErrorBody,
  ) {
    const messages = toMessages(body?.message);
    // i18n-ignore
    super(messages[0] ?? `Request failed with status ${status}`);
    // i18n-ignore
    this.name = "ApiError";
    this.messages = messages;
  }
}

function toMessages(message: ErrorBody["message"]): string[] {
  if (Array.isArray(message)) return message;
  return message ? [message] : [];
}

/** Auth calls that must not trigger the refresh-and-retry flow. */
const NO_REFRESH_PATHS = ["/auth/login", "/auth/refresh", "/auth/logout"];

/**
 * Fetch wrapper for the TaskPlus REST API (backend handoff §4):
 * - same-origin `/api/v1/...` (proxied to the backend by next.config.ts);
 * - `Authorization: Bearer <access token>` and `X-Client-Source: web` on every request;
 * - cookies included, so the httpOnly refresh cookie reaches the auth endpoints;
 * - on 401: refresh once (shared across parallel requests) and retry; if the refresh fails,
 *   emit "expired" so the app returns to the login page.
 */
export async function apiClient<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response = await send(path, init);

  if (response.status === 401 && !NO_REFRESH_PATHS.includes(path)) {
    const token = await refreshAccessToken();
    if (!token) {
      emitSessionEvent("expired");
    } else {
      // A 401 with a fresh token is about the request itself (e.g. a wrong current
      // password), not the session — return it to the caller instead of signing out.
      response = await send(path, init);
    }
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => undefined)) as ErrorBody | undefined;
    const error = new ApiError(response.status, body);
    // Permissions may have changed on the backend → let the app re-fetch /auth/me.
    // Not for /auth/* (avoids a loop) and not for the CORS "Origin not allowed" 403.
    if (
      response.status === 403 &&
      !path.startsWith("/auth/") &&
      error.message !== "Origin not allowed"
    ) {
      emitSessionEvent("forbidden");
    }
    throw error;
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function send(path: string, init: RequestInit): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("X-Client-Source", "web");
  if (init.body && !(init.body instanceof FormData)) {
    // i18n-ignore
    headers.set("Content-Type", "application/json");
  }
  const token = getAccessToken();
  if (token) {
    // i18n-ignore
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(`${env.apiBaseUrl}${path}`, { ...init, headers, credentials: "include" });
}
