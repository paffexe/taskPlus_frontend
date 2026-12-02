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
