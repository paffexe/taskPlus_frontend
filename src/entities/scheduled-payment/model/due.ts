import { formatDateOnly } from "@/shared/lib/format-date";
import type { Translator } from "@/shared/i18n";

/** What was planned: a date, or N days after the order is accepted. */
export type Due =
  | { kind: "DATE"; dueOn: string; afterAcceptanceDays: null }
  | { kind: "AFTER_ACCEPTANCE"; dueOn: null; afterAcceptanceDays: number };

/** "qabuldan 3 kun keyin", "qabul qilingan kuni". */
export function afterAcceptanceText(t: Translator, days: number): string {
  return days === 0 ? t("scheduledPayment.due.qabulQilinganKuni") : t("scheduledPayment.due.qabuldanKunKeyin", { days });
}

/** The plan in words: "10.12.2026" or "Qabuldan 3 kun keyin". */
export function dueText(t: Translator, due: Due): string {
  if (due.kind === "DATE") return formatDateOnly(due.dueOn);
  const text = afterAcceptanceText(t, due.afterAcceptanceDays);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
