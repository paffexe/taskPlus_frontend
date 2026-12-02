/**
 * Uzbekistan phone numbers: "+998" followed by 9 digits (operator code + number).
 * Forms show the prefix as fixed text and keep only the 9 digits, spaced "90 123 45 67".
 */
export const UZ_PHONE_PREFIX = "+998";
export const UZ_PHONE_DIGITS = 9;

const GROUPS = [2, 3, 2, 2];

/**
 * Up to 9 national digits from whatever was typed or pasted. A pasted full number
 * ("+998 90 123 45 67" or "998901234567") loses its country code.
 */
export function normalizePhoneDigits(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.length > UZ_PHONE_DIGITS && digits.startsWith("998")) digits = digits.slice(3);
  return digits.slice(0, UZ_PHONE_DIGITS);
}

/** "901234567" → "90 123 45 67" (also for a partly typed number). */
export function formatPhoneDigits(digits: string): string {
  const parts: string[] = [];
  let start = 0;
  for (const size of GROUPS) {
    const part = digits.slice(start, start + size);
    if (!part) break;
    parts.push(part);
    start += size;
  }
  return parts.join(" ");
}

/** Form value → API value: "90 123 45 67" → "+998901234567", "" → null. */
export function toApiPhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  return digits ? `${UZ_PHONE_PREFIX}${digits}` : null;
}

/**
 * API value → form value: "+998901234567" → "90 123 45 67". A number from another country
 * is returned as its digits, so the form asks for a valid Uzbek number before saving.
 */
export function fromApiPhone(phone: string | null): string {
  if (!phone) return "";
  const match = /^\+?998(\d{9})$/.exec(phone);
  return match ? formatPhoneDigits(match[1]) : phone.replace(/\D/g, "");
}

/** For display: "+998901234567" → "+998 90 123 45 67"; other numbers as they are. */
export function formatPhone(phone: string): string {
  const match = /^\+998(\d{9})$/.exec(phone);
  return match ? `${UZ_PHONE_PREFIX} ${formatPhoneDigits(match[1])}` : phone;
}
