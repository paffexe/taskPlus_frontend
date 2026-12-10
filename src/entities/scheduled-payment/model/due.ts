import { formatDateOnly } from "@/shared/lib/format-date";

/** What was planned: a date, or N days after the order is accepted. */
export type Due =
  | { kind: "DATE"; dueOn: string; afterAcceptanceDays: null }
  | { kind: "AFTER_ACCEPTANCE"; dueOn: null; afterAcceptanceDays: number };

/** "qabuldan 3 kun keyin", "qabul qilingan kuni". */
export function afterAcceptanceText(days: number): string {
  return days === 0 ? "qabul qilingan kuni" : `qabuldan ${days} kun keyin`;
}

/** The plan in words: "10.12.2026" or "Qabuldan 3 kun keyin". */
export function dueText(due: Due): string {
  if (due.kind === "DATE") return formatDateOnly(due.dueOn);
  const text = afterAcceptanceText(due.afterAcceptanceDays);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
