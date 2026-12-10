import type { useTranslations } from "next-intl";

export { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, localeNames, routing } from "./routing";
export type { Locale } from "./routing";

/** The root translator from `useTranslations()`, for helpers that build text outside a component. */
export type Translator = ReturnType<typeof useTranslations<never>>;

/** Any full message key, e.g. "shared.errors.network": what `t(key)` accepts. */
export type MessageKey = Parameters<Translator>[0];
