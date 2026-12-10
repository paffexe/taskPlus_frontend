import { ApiError, ERROR_KEYS } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** Exact English messages (handoff §14) → Uzbek. */
const messages = (t: Translator): Record<string, string> => ({
  "Send either dueOn or afterAcceptanceDays": t("manageScheduledPayment.scheduleError.sananiYokiQabuldanKeyingi"),
  "dueOn must not be before the order's agreedAt":
    t("manageScheduledPayment.scheduleError.sanaBuyurtmaKelishilganKundan"),
  "afterAcceptanceDays must be a whole number from 0 to 365":
    t("manageScheduledPayment.scheduleError.kunlarSoni0Dan"),
  "amount must be a whole number from 1 to 999999999999999": t("manageScheduledPayment.scheduleError.summaniTogriKiriting"),
  "Reopen the order first": t("manageScheduledPayment.scheduleError.buyurtmaBekorQilinganAvval"),
  "Planned payment is cancelled":
    t("manageScheduledPayment.scheduleError.buRejadagiTolovBekor"),
  "reason is required to cancel a planned payment": t("manageScheduledPayment.scheduleError.sababiniYozing"),
  "Planned payment is already paid":
    t("manageScheduledPayment.scheduleError.buTolovToliqTolangan"),
  "The planned payment belongs to another order": t("manageScheduledPayment.scheduleError.buRejadagiTolovBoshqa"),
  "Only income can be linked to a planned payment":
    t("manageScheduledPayment.scheduleError.rejadagiTolovgaFaqatKirimni"),
  "Transaction is archived": t("manageScheduledPayment.scheduleError.kirimArxivdaAvvalUni"),
  "Restore the planned payment first": t("manageScheduledPayment.scheduleError.rejadagiTolovArxivdaAvval"),
  "Restore the order first": t("manageScheduledPayment.scheduleError.buyurtmaArxivdaAvvalUni"),
  "Restore the project first": t("manageScheduledPayment.scheduleError.loyihaArxivdaAvvalLoyihani"),
  "Restore the client first": t("manageScheduledPayment.scheduleError.mijozArxivdaAvvalMijozni"),
  "Planned payment is already archived": t("manageScheduledPayment.scheduleError.rejadagiTolovAllaqachonArxivda"),
  "Planned payment is not archived": t("manageScheduledPayment.scheduleError.rejadagiTolovArxivdaEmas"),
  "Only archived planned payments can be deleted permanently":
    t("manageScheduledPayment.scheduleError.faqatArxivdagiRejadagiTolovni"),
  "Planned payment not found":
    t("manageScheduledPayment.scheduleError.rejadagiTolovTopilmadiEhtimol"),
  "Transaction not found": t("manageScheduledPayment.scheduleError.kirimTopilmadiYokiUni"),
  "Order not found": t("manageScheduledPayment.scheduleError.buyurtmaTopilmadiEhtimolU"),
});

/** Messages that belong to the due field of a form. */
const dueMessages = new Set([
  // i18n-ignore
  "Send either dueOn or afterAcceptanceDays",
  "dueOn must not be before the order's agreedAt",
  "afterAcceptanceDays must be a whole number from 0 to 365",
]);

/** Errors from any write to the payment schedule. */
export function getScheduleError(t: Translator, error: unknown): string {
  if (!(error instanceof ApiError)) return t(ERROR_KEYS.network);
  const known = error.messages.map((message) => messages(t)[message]).find(Boolean);
  if (known) return known;
  // The forms check the same rules first, so this only shows if the two ever disagree.
  if (error.status === 400) return t("manageScheduledPayment.scheduleError.malumotlarNotogriMaydonlarniTekshiring");
  if (error.status === 403) return t(ERROR_KEYS.forbidden);
  // i18n-ignore
  if (error.status === 404) return messages(t)["Planned payment not found"];
  if (error.status === 429) return t(ERROR_KEYS.tooManyRequests);
  return t(ERROR_KEYS.server);
}

/** The message for the due field, when the error is about it. */
export function getDueError(t: Translator, error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const message = error.messages.find((text) => dueMessages.has(text));
  return message ? messages(t)[message] : null;
}
