import { SESSION_HINT_COOKIE } from "@/shared/config";

/**
 * The refresh cookie (`tp_refresh`) is httpOnly and scoped to /api/v1/auth, so the Next.js
 * server never sees it on page requests. This marker — no secret, just "1" — is set when the
 * browser gets an access token and removed when the session ends, so proxy.ts can send
 * visitors without a session to the login page before any panel page is served.
 *
 * It is a hint, not a credential: every API call still needs a valid token. A stale marker
 * (refresh cookie expired meanwhile) only means the client-side SessionGuard does the redirect.
 */
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // the refresh token's lifetime (handoff §4)

export function markSignedIn(): void {
  writeCookie(`1; Max-Age=${MAX_AGE_SECONDS}`);
}

export function markSignedOut(): void {
  writeCookie("; Max-Age=0");
}

function writeCookie(valueAndAge: string): void {
  if (typeof document === "undefined") return;
  // Lax, not Strict: opening a panel link from Telegram or e-mail must keep the user in.
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_HINT_COOKIE}=${valueAndAge}; Path=/; SameSite=Lax${secure}`;
}
