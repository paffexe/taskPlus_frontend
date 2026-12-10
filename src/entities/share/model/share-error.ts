import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** Exact English messages (handoff §11) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "Employee not found": t("share.shareError.xodimTopilmadiUArxivlangan"),
  "Order not found": t("share.shareError.buyurtmaTopilmadiEhtimolU"),
  "Restore the order first": t("share.shareError.avvalBuyurtmaniArxivdanTiklang"),
  "Restore the project first": t("share.shareError.loyihaArxivdaAvvalLoyihani"),
  "Restore the client first": t("share.shareError.mijozArxivdaAvvalMijozni"),
});

/** Errors from saving a share setting. */
export function getShareError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = messages(t)[error.message];
  if (known) return known;
  // The form checks the same rules first, so this only shows if the two ever disagree.
  if (error.status === 400) return t("share.shareError.malumotlarNotogriFoizYoki");
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}
