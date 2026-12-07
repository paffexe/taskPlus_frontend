const dateParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Formats a date as DD.MM.YYYY in Asia/Tashkent time (TZ §8.4). */
export function formatDate(value: string | number | Date): string {
  const parts = dateParts.formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${part("day")}.${part("month")}.${part("year")}`;
}

/** Formats a date-only value "2025-03-15" as 15.03.2025 (no time-zone conversion). */
export function formatDateOnly(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : value;
}

const dateTimeParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Formats a moment as DD.MM.YYYY HH:mm in Asia/Tashkent time. */
export function formatDateTime(value: string | number | Date): string {
  const parts = dateTimeParts.formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${part("day")}.${part("month")}.${part("year")} ${part("hour")}:${part("minute")}`;
}

const isoDateParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tashkent",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today in Asia/Tashkent as "2026-12-05": what the backend calls "today" (handoff §2). */
export function todayDateOnly(now: Date = new Date()): string {
  return isoDateParts.format(now);
}

/** Whole days from date-only `from` to `to` ("2026-12-01" → "2026-12-05" = 4; negative if earlier). */
export function daysBetween(from: string, to: string): number {
  const day = (value: string) => Date.UTC(+value.slice(0, 4), +value.slice(5, 7) - 1, +value.slice(8, 10));
  return Math.round((day(to) - day(from)) / 86_400_000);
}

/** A moment as Tashkent's date and time for form fields: { date: "2026-12-05", time: "10:30" }. */
export function toDateAndTime(value: string | number | Date): { date: string; time: string } {
  return { date: todayDateOnly(new Date(value)), time: formatDateTime(value).slice(-5) };
}

/** The other way: Tashkent's "2026-12-05" and "10:30" → an ISO moment (UTC+5 all year). */
export function fromDateAndTime(date: string, time: string): string {
  return new Date(`${date}T${time}:00+05:00`).toISOString();
}
