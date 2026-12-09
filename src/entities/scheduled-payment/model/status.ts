/** Handoff §14: worked out by the backend on every read, never set by hand. */
export const SCHEDULE_STATUSES = [
  "EXPECTED",
  "AWAITING_ACCEPTANCE",
  "PARTIAL",
  "OVERDUE",
  "PAID",
  "CANCELLED",
] as const;
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];

export const scheduleStatusLabels: Record<ScheduleStatus, string> = {
  EXPECTED: "Kutilmoqda",
  AWAITING_ACCEPTANCE: "Qabulni kutmoqda",
  PARTIAL: "Qisman toʻlandi",
  OVERDUE: "Muddati oʻtdi",
  PAID: "Toʻlandi",
  CANCELLED: "Bekor qilindi",
};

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
