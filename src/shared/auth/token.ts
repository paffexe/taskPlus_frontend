/**
 * Access-token store (TZ §8.1: access token 15 min, refresh token in an httpOnly cookie).
 *
 * The access token lives in memory only — never in localStorage — so injected scripts
 * cannot read it from storage. After a page reload it is restored by calling the
 * refresh endpoint, which reads the httpOnly cookie on the server.
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}
