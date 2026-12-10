import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** Exact English messages (handoff §10, order parts) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "Restore the part first": t("settings.partError.avvalQismniArxivdanTiklang"),
  "Part is already archived": t("settings.partError.qismAllaqachonArxivda"),
  "Part is not archived": t("settings.partError.qismArxivdaEmas"),
  "Only archived parts can be deleted permanently":
    t("settings.partError.faqatArxivdagiQismniButunlay"),
  "Part is still used by other records":
    t("settings.partError.buQismKimgadirBerilgan"),
  "Part not found": t("settings.partError.qismTopilmadiEhtimolU"),
  "name is already taken": t("settings.partError.shuNomliQismAllaqachon"),
});

export function getPartError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = messages(t)[error.message];
  if (known) return known;
  if (error.status === 400 && error.messages.some((text) => text.startsWith("name"))) {
    return t("settings.partError.nomi1BelgiBolsin", { partNameMaxLength: PART_NAME_MAX_LENGTH });
  }
  // i18n-ignore
  if (error.status === 404) return messages(t)["Part not found"];
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** Backend limit. */
export const PART_NAME_MAX_LENGTH = 50;
