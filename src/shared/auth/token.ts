import { markSignedIn, markSignedOut } from "./session-hint";

/**
 * Access-token store (backend handoff §4): the 15-minute access token is kept in memory
 * only — never in localStorage/sessionStorage. The refresh token is an httpOnly cookie
 * (`tp_refresh`) that JavaScript cannot read; after a reload the access token is restored
 * by calling POST /auth/refresh.
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string): void {
  accessToken = token;
  markSignedIn();
}

/** Ends the session on this browser (also for proxy.ts: see session-hint.ts). */
export function clearAccessToken(): void {
  accessToken = null;
  markSignedOut();
}
