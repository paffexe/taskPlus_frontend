import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
} from "@/shared/api";

/** Exact English messages (handoff §11) → Uzbek. */
const messages: Record<string, string> = {
  "Employee not found": "Xodim topilmadi: u arxivlangan yoki oʻchirilgan.",
  "Order not found": "Buyurtma topilmadi. Ehtimol, u oʻchirilgan.",
  "Order is closed": "Buyurtma yopilgan: ulushini oʻzgartirib boʻlmaydi.",
  "Reopen the order first": "Buyurtma bekor qilingan: avval uni qayta oching.",
  "Restore the order first": "Avval buyurtmani arxivdan tiklang.",
  "Restore the project first": "Loyiha arxivda: avval loyihani arxivdan tiklang.",
  "Restore the client first": "Mijoz arxivda: avval mijozni arxivdan tiklang.",
};

/** Errors from saving a share setting. */
export function getShareError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  const known = messages[error.message];
  if (known) return known;
  // The form checks the same rules first, so this only shows if the two ever disagree.
  if (error.status === 400) return "Maʼlumotlar notoʻgʻri. Foiz yoki summani tekshiring.";
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  return SERVER_ERROR_TEXT;
}
