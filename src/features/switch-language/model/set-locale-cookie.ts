import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "@/shared/i18n";

/** The cookie the proxy reads to pick the language (no prefix in the address). */
export function localeCookieString(locale: Locale): string {
  return `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
}

/** Saves the language for the next requests; the caller reloads the page to apply it. */
export function setLocaleCookie(locale: Locale): void {
  document.cookie = localeCookieString(locale);
}
