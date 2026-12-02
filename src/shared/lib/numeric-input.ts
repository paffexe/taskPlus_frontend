import type { ChangeEvent } from "react";

export type NumericInputOptions = {
  /** Digits allowed after the decimal separator; 0 = whole numbers only. */
  decimals?: number;
  /** Digits allowed before the decimal separator (or in total for whole numbers). */
  maxIntegerDigits?: number;
};

/**
 * Keeps only what a number may contain: digits and, when `decimals` > 0, one "." or ","
 * (the backend form schemas accept either) with at most `decimals` digits after it.
 */
export function sanitizeNumericInput(
  value: string,
  { decimals = 0, maxIntegerDigits = Infinity }: NumericInputOptions = {},
): string {
  if (decimals === 0) return value.replace(/\D/g, "").slice(0, maxIntegerDigits);

  const cleaned = value.replace(/[^\d.,]/g, "");
  const separatorAt = cleaned.search(/[.,]/);
  if (separatorAt === -1) return cleaned.slice(0, maxIntegerDigits);

  const integer = cleaned.slice(0, separatorAt).slice(0, maxIntegerDigits);
  const fraction = cleaned
    .slice(separatorAt + 1)
    .replace(/[.,]/g, "")
    .slice(0, decimals);
  return `${integer}${cleaned[separatorAt]}${fraction}`;
}

/**
 * Wraps an input's onChange (e.g. from react-hook-form's `register`) so letters and other
 * characters never get into a numeric field — typed, pasted or autofilled. The cursor stays
 * where it was when a character is dropped.
 */
export function numericOnChange<E extends ChangeEvent<HTMLInputElement>>(
  onChange: (event: E) => unknown,
  options: NumericInputOptions = {},
) {
  return (event: E) => {
    const input = event.target;
    const raw = input.value;
    const clean = sanitizeNumericInput(raw, options);
    if (clean !== raw) {
      const caret = sanitizeNumericInput(raw.slice(0, input.selectionStart ?? raw.length), options)
        .length;
      input.value = clean;
      input.setSelectionRange(caret, caret);
    }
    return onChange(event);
  };
}
