import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
} from "@/shared/api";

/** Exact English messages (handoff §14) → Uzbek. */
const messages: Record<string, string> = {
  "Send either dueOn or afterAcceptanceDays": "Sanani yoki qabuldan keyingi kunlarni kiriting.",
  "dueOn must not be before the order's agreedAt":
    "Sana buyurtma kelishilgan kundan oldin boʻlmasin.",
  "afterAcceptanceDays must be a whole number from 0 to 365":
    "Kunlar soni 0 dan 365 gacha butun son boʻlsin.",
  "amount must be a whole number from 1 to 999999999999999": "Summani toʻgʻri kiriting.",
  "Reopen the order first": "Buyurtma bekor qilingan: avval uni qayta oching.",
  "Planned payment is cancelled":
    "Bu rejadagi toʻlov bekor qilingan: avval uni qayta oching.",
  "reason is required to cancel a planned payment": "Sababini yozing.",
  "Planned payment is already paid":
    "Bu toʻlov toʻliq toʻlangan: uni bekor qilib boʻlmaydi.",
  "The planned payment belongs to another order": "Bu rejadagi toʻlov boshqa buyurtmaniki.",
  "Only income can be linked to a planned payment":
    "Rejadagi toʻlovga faqat kirimni bogʻlash mumkin.",
  "Transaction is archived": "Kirim arxivda: avval uni tiklang.",
  "Restore the planned payment first": "Rejadagi toʻlov arxivda: avval uni tiklang.",
  "Restore the order first": "Buyurtma arxivda: avval uni tiklang.",
  "Restore the project first": "Loyiha arxivda: avval loyihani tiklang.",
  "Restore the client first": "Mijoz arxivda: avval mijozni tiklang.",
  "Planned payment is already archived": "Rejadagi toʻlov allaqachon arxivda.",
  "Planned payment is not archived": "Rejadagi toʻlov arxivda emas.",
  "Only archived planned payments can be deleted permanently":
    "Faqat arxivdagi rejadagi toʻlovni butunlay oʻchirish mumkin.",
  "Planned payment not found":
    "Rejadagi toʻlov topilmadi. Ehtimol, u arxivlangan yoki oʻchirilgan.",
  "Transaction not found": "Kirim topilmadi yoki uni koʻrishga ruxsatingiz yoʻq.",
  "Order not found": "Buyurtma topilmadi. Ehtimol, u oʻchirilgan.",
};

/** Messages that belong to the due field of a form. */
const dueMessages = new Set([
  "Send either dueOn or afterAcceptanceDays",
  "dueOn must not be before the order's agreedAt",
  "afterAcceptanceDays must be a whole number from 0 to 365",
]);

/** Errors from any write to the payment schedule. */
export function getScheduleError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  const known = error.messages.map((message) => messages[message]).find(Boolean);
  if (known) return known;
  // The forms check the same rules first, so this only shows if the two ever disagree.
  if (error.status === 400) return "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring.";
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 404) return messages["Planned payment not found"];
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  return SERVER_ERROR_TEXT;
}

/** The message for the due field, when the error is about it. */
export function getDueError(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const message = error.messages.find((text) => dueMessages.has(text));
  return message ? messages[message] : null;
}
