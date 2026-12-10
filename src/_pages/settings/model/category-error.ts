import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** Exact English messages (handoff §9) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "Move the services to another category first":
    t("settings.categoryError.hasServices"),
  "Restore the category first": t("settings.categoryError.avvalKategoriyaniArxivdanTiklang"),
  "Category is already archived": t("settings.categoryError.kategoriyaAllaqachonArxivda"),
  "Category is not archived": t("settings.categoryError.kategoriyaArxivdaEmas"),
  "Only archived categories can be deleted permanently":
    t("settings.categoryError.faqatArxivdagiKategoriyaniButunlay"),
  "Category is still used by other records":
    t("settings.categoryError.hasServicesIncludingArchived"),
  "Category not found": t("settings.categoryError.kategoriyaTopilmadiEhtimolU"),
  "name is already taken": t("settings.categoryError.shuNomliKategoriyaAllaqachon"),
});

export function getCategoryError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = messages(t)[error.message];
  if (known) return known;
  if (error.status === 400 && error.messages.some((text) => text.startsWith("name"))) {
    return t("settings.categoryError.nomi1BelgiBolsin", { categoryNameMaxLength: CATEGORY_NAME_MAX_LENGTH });
  }
  // i18n-ignore
  if (error.status === 404) return messages(t)["Category not found"];
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** Backend limit. */
export const CATEGORY_NAME_MAX_LENGTH = 100;
