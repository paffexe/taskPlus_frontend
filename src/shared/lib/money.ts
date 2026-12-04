/**
 * Money (handoff §3): a string of digits in whole units of its own currency, always next to
 * the currency. Never a float, never converted, never added across currencies.
 */
export const CURRENCIES = ["UZS", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** What the backend accepts: 1 to 999 999 999 999 999, no leading zero. */
export const MONEY_PATTERN = /^[1-9]\d{0,14}$/;
export const MONEY_MAX_DIGITS = 15;

/** "5000000" → "5 000 000" (a leading "-" is kept). `separator`: a no-break space by default. */
export function groupDigits(amount: string, separator = " "): string {
  const negative = amount.startsWith("-");
  const digits = negative ? amount.slice(1) : amount;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return negative ? `-${grouped}` : grouped;
}

/** "5000000", "UZS" → "5 000 000 UZS". */
export function formatMoney(amount: string, currency: Currency): string {
  return `${groupDigits(amount)} ${currency}`;
}
