
import type { Translator } from "@/shared/i18n";/** Handoff §14: worked out by the backend on every read, never set by hand. */
export const SCHEDULE_STATUSES = [
  "EXPECTED",
  "AWAITING_ACCEPTANCE",
  "PARTIAL",
  "OVERDUE",
  "PAID",
  "CANCELLED",
] as const;
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];

export const scheduleStatusLabels = (t: Translator): Record<ScheduleStatus, string> => ({
  EXPECTED: t("scheduledPayment.status.EXPECTED"),
  AWAITING_ACCEPTANCE: t("scheduledPayment.status.AWAITING_ACCEPTANCE"),
  PARTIAL: t("scheduledPayment.status.PARTIAL"),
  OVERDUE: t("scheduledPayment.status.OVERDUE"),
  PAID: t("scheduledPayment.status.PAID"),
  CANCELLED: t("scheduledPayment.status.CANCELLED"),
});

/** Money still to come: the list's default ("who owes what"). */
export const OWED_SCHEDULE_STATUSES: readonly ScheduleStatus[] = [
  "EXPECTED",
  "AWAITING_ACCEPTANCE",
  "PARTIAL",
  "OVERDUE",
];

export function isScheduleOwed(status: ScheduleStatus): boolean {
  return OWED_SCHEDULE_STATUSES.includes(status);
}
