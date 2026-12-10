import { env } from "@/shared/config";
import { clearAccessToken, setAccessToken } from "./token";

/** Error from the refresh call that is not "signed out" (network down, 403 origin, 5xx). */
export class RefreshFailedError extends Error {
  constructor(public readonly status: number | null) {
    // i18n-ignore
    super(status ? `Token refresh failed with ${status}` : "Token refresh failed: network error");
    // i18n-ignore
    this.name = "RefreshFailedError";
  }
}

let inFlight: Promise<string | null> | null = null;

/**
 * Gets a new access token using the refresh cookie.
 * Resolves to the token, or `null` when the session is over (401 → go to login).
 *
 * The refresh token is single-use and rotated on every call (handoff §4, step 4), so:
 * - parallel callers in this tab share one in-flight request;
 * - tabs take turns through a Web Lock, so the next tab refreshes with the rotated cookie
 *   instead of replaying the old one (which the backend treats as theft).
 */
export function refreshAccessToken(): Promise<string | null> {
  inFlight ??= withRefreshLock(requestNewToken).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function withRefreshLock(task: () => Promise<string | null>): Promise<string | null> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("taskplus-auth-refresh", task);
  }
  return task();
}

async function requestNewToken(): Promise<string | null> {
  let response: Response;
  try {
    response = await fetch(`${env.apiBaseUrl}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "X-Client-Source": "web" },
    });
  } catch {
    throw new RefreshFailedError(null);
  }

  if (response.status === 401) {
    clearAccessToken();
    return null;
  }
  if (!response.ok) {
    throw new RefreshFailedError(response.status);
  }

  const { accessToken } = (await response.json()) as { accessToken: string };
  setAccessToken(accessToken);
  return accessToken;
}
