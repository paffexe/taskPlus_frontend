import { defineRouting } from "next-intl/routing";

/** Name of the cookie that remembers each browser's language. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** One year, in seconds: how long a browser remembers its language. */
export const LOCALE_COOKIE_MAX_AGE = 31_536_000;

/**
 * The languages the app is served in. The language never appears in the URL: the proxy rewrites
 * /orders to /uz/orders internally from the cookie (app/[locale] is a hidden folder).
 * To add a language: add its code here, its name in `localeNames`, and messages/<code>.json.
 */
export const routing = defineRouting({
  locales: ["uz", "uz-Cyrl", "ru"],
  defaultLocale: "uz",
  localePrefix: "never",
  localeCookie: { name: LOCALE_COOKIE, maxAge: LOCALE_COOKIE_MAX_AGE },
});

export type Locale = (typeof routing.locales)[number];

/** Each language's own name for itself; never translated. */
export const localeNames: Record<Locale, string> = {
  // i18n-ignore
  uz: "Oʻzbekcha",
  // i18n-ignore
  "uz-Cyrl": "Ўзбекча",
  // i18n-ignore
  ru: "Русский",
};
