import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { loadMessages } from "./load-messages";
import { routing } from "./routing";

/**
 * The language comes from the hidden app/[locale] segment (next/root-params), which keeps
 * pages prebuilt: reading the cookie here would make every page render per request.
 */
export default getRequestConfig(async () => {
  const value = await rootLocale();
  const locale = hasLocale(routing.locales, value) ? value : routing.defaultLocale;
  return { locale, messages: await loadMessages(locale) };
});
