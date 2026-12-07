import {
  ApiError,
  FORBIDDEN_TEXT,
  NETWORK_ERROR_TEXT,
  SERVER_ERROR_TEXT,
  TOO_MANY_REQUESTS_TEXT,
} from "@/shared/api";

/** Exact English messages (handoff §12) → Uzbek. */
const messages: Record<string, string> = {
  "paidAt must not be in the future": "Sana kelajakda boʻlmasin.",
  "userId must be an employee": "Bu xodim arxivda yoki oʻchirilgan. Boshqasini tanlang.",
  "receivedById must be an employee":
    "Pulni olgan xodim arxivda yoki oʻchirilgan. Boshqasini tanlang.",
  "Restore the order first": "Buyurtma arxivda: avval uni tiklang.",
  "Restore the project first": "Loyiha arxivda: avval loyihani tiklang.",
  "Restore the client first": "Mijoz arxivda: avval mijozni tiklang.",
  "Approved transactions cannot be changed":
    "Bu tranzaksiya allaqachon tasdiqlangan: uni faqat qaytarish mumkin.",
  "Restore the transaction first": "Qoralama arxivda: avval uni tiklang.",
  "Transaction is already archived": "Qoralama allaqachon arxivda.",
  "Transaction is not archived": "Qoralama arxivda emas.",
  "Only archived drafts can be deleted permanently":
    "Faqat arxivdagi qoralamani butunlay oʻchirish mumkin.",
  "Set the manager's share on the order first: the fixed amount is in another currency":
    "Menejer ulushi boshqa valyutada: avval buyurtma sahifasida ulushni belgilang.",
  "The order's currency has changed: edit the payment first":
    "Buyurtmaning valyutasi oʻzgargan: avval toʻlovni tahrirlab, saqlang.",
  "Only approved transactions can be reversed": "Faqat tasdiqlangan tranzaksiyani qaytarish mumkin.",
  "A reversal cannot be reversed": "Qaytarishning oʻzini qaytarib boʻlmaydi.",
  "amount is more than what is left to reverse": "Summa qaytarish mumkin boʻlganidan koʻp.",
  "Transaction is already fully reversed": "Bu tranzaksiya allaqachon toʻliq qaytarilgan.",
  "Transaction not found": "Tranzaksiya topilmadi. Ehtimol, u oʻchirilgan.",
  "Order not found": "Buyurtma topilmadi. Ehtimol, u oʻchirilgan.",
};

/** Errors from any write to transactions. */
export function getTransactionError(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR_TEXT;
  const known = messages[error.message];
  if (known) return known;
  // The forms check the same rules first, so this only shows if the two ever disagree.
  if (error.status === 400) return "Maʼlumotlar notoʻgʻri. Maydonlarni tekshiring.";
  if (error.status === 403) return FORBIDDEN_TEXT;
  if (error.status === 404) return messages["Transaction not found"];
  if (error.status === 429) return TOO_MANY_REQUESTS_TEXT;
  return SERVER_ERROR_TEXT;
}
