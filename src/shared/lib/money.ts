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

/** Amounts can be longer than a float keeps exactly, so they are compared as BigInt. */
export function compareMoney(a: string, b: string): number {
  const x = BigInt(a);
  const y = BigInt(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** "-500" → "500". */
export function absMoney(amount: string): string {
  return amount.startsWith("-") ? amount.slice(1) : amount;
}

/** The opposite sign: "500" → "-500", "-500" → "500", "0" → "0". */
export function negateMoney(amount: string): string {
  if (amount.startsWith("-")) return amount.slice(1);
  return amount === "0" ? amount : `-${amount}`;
}

/** With its sign spelled out: "+500 USD", "−500 USD", "0 USD". */
export function formatSignedMoney(amount: string, currency: Currency): string {
  const sign = amount.startsWith("-") ? "−" : amount === "0" ? "" : "+";
  return `${sign}${formatMoney(absMoney(amount), currency)}`;
}
