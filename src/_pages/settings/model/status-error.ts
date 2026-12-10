import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** Exact English messages (handoff §8) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "Choose another default status instead":
    t("settings.statusError.standartStatusniOlibBolmaydi"),
  "Choose another default status first": t("settings.statusError.avvalBoshqaStatusniStandart"),
  "Move the projects to another status first":
    t("settings.statusError.buStatusdaLoyihalarBor"),
  "Restore the status first": t("settings.statusError.avvalStatusniArxivdanTiklang"),
  "Status is already archived": t("settings.statusError.alreadyArchived"),
  "Status is not archived": t("settings.statusError.notArchived"),
  "ids must list every active status once":
    t("settings.statusError.statuslarRoyxatiOzgarganSahifani"),
  "Status not found": t("settings.statusError.statusTopilmadiEhtimolU"),
  "name is already taken": t("settings.statusError.nameTaken"),
});

export function getStatusError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = messages(t)[error.message];
  if (known) return known;
  if (error.status === 400 && error.messages.some((text) => text.startsWith("name"))) {
    return t("settings.statusError.nomi150Belgi");
  }
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** Backend limit. */
export const STATUS_NAME_MAX_LENGTH = 50;
