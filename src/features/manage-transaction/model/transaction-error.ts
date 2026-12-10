import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** Exact English messages (handoff §12) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "paidAt must not be in the future": t("manageTransaction.transactionError.sanaKelajakdaBolmasin"),
  "userId must be an employee": t("manageTransaction.transactionError.buXodimArxivdaYoki"),
  "receivedById must be an employee":
    t("manageTransaction.transactionError.pulniOlganXodimArxivda"),
  "Restore the order first": t("manageTransaction.transactionError.buyurtmaArxivdaAvvalUni"),
  "Restore the project first": t("manageTransaction.transactionError.loyihaArxivdaAvvalLoyihani"),
  "Restore the client first": t("manageTransaction.transactionError.mijozArxivdaAvvalMijozni"),
  "Approved transactions cannot be changed":
    t("manageTransaction.transactionError.buTranzaksiyaAllaqachonTasdiqlangan"),
  "Restore the transaction first": t("manageTransaction.transactionError.qoralamaArxivdaAvvalUni"),
  "Transaction is already archived": t("manageTransaction.transactionError.qoralamaAllaqachonArxivda"),
  "Transaction is not archived": t("manageTransaction.transactionError.qoralamaArxivdaEmas"),
  "Only archived drafts can be deleted permanently":
    t("manageTransaction.transactionError.faqatArxivdagiQoralamaniButunlay"),
  "Set the manager's share on the order first: the fixed amount is in another currency":
    t("manageTransaction.transactionError.menejerUlushiBoshqaValyutada"),
  "The order's currency has changed: edit the payment first":
    t("manageTransaction.transactionError.buyurtmaningValyutasiOzgarganAvval"),
  "Only approved transactions can be reversed": t("manageTransaction.transactionError.faqatTasdiqlanganTranzaksiyaniQaytarish"),
  "A reversal cannot be reversed": t("manageTransaction.transactionError.qaytarishningOziniQaytaribBolmaydi"),
  "amount is more than what is left to reverse": t("manageTransaction.transactionError.summaQaytarishMumkinBolganidan"),
  "Transaction is already fully reversed": t("manageTransaction.transactionError.buTranzaksiyaAllaqachonToliq"),
  "Transaction not found": t("manageTransaction.transactionError.tranzaksiyaTopilmadiEhtimolU"),
  "Order not found": t("manageTransaction.transactionError.buyurtmaTopilmadiEhtimolU"),
});

/** Errors from any write to transactions. */
export function getTransactionError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = messages(t)[error.message];
  if (known) return known;
  // The forms check the same rules first, so this only shows if the two ever disagree.
  if (error.status === 400) return t("manageTransaction.transactionError.malumotlarNotogriMaydonlarniTekshiring");
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  // i18n-ignore
  if (error.status === 404) return messages(t)["Transaction not found"];
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}
