import type { Messages } from "next-intl";
import uz from "../../../messages/uz.json";
import type { Locale } from "./routing";

type Tree = { [key: string]: string | Tree };

/** Deep merge: every key the override leaves out keeps the base value. Neither input changes. */
export function mergeMessages<T>(base: T, override: unknown): T {
  const result: Tree = { ...(base as Tree) };
  for (const [key, value] of Object.entries((override ?? {}) as Tree)) {
    const current = result[key];
    result[key] =
      typeof value === "object" && typeof current === "object" ? mergeMessages(current, value) : value;
  }
  return result as T;
}

/**
 * A language's messages, laid over the Uzbek ones: a text not yet translated shows in Uzbek,
 * never as a raw key.
 */
export async function loadMessages(locale: Locale): Promise<Messages> {
  if (locale === "uz") return uz as Messages;
  const own = (await import(`../../../messages/${locale}.json`)).default;
  return mergeMessages(uz as Messages, own);
}
