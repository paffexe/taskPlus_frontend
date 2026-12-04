"use client";

import { useLayoutEffect, useRef, type ComponentProps, type Ref } from "react";
import { MONEY_MAX_DIGITS, groupDigits } from "@/shared/lib/money";
import { Input } from "@/shared/ui/input";

type MoneyInputProps = Omit<ComponentProps<"input">, "value" | "onChange" | "type" | "ref"> & {
  /** Digits only ("5000000"), or "" when empty. */
  value: string;
  onChange: (digits: string) => void;
  ref?: Ref<HTMLInputElement>;
};

/** Index in `text` right after its `count`-th digit (0 → the start). */
function afterDigit(text: string, count: number): number {
  if (count === 0) return 0;
  let seen = 0;
  for (let index = 0; index < text.length; index++) {
    if (/\d/.test(text[index]) && ++seen === count) return index + 1;
  }
  return text.length;
}

/**
 * A whole amount, shown grouped as it is typed ("5 000 000"). Only digits get in (typed or
 * pasted), without leading zeros, at most 15; the cursor keeps its place among the digits.
 */
export function MoneyInput({ value, onChange, ref, ...props }: MoneyInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const caret = useRef<number | null>(null);
  const shown = groupDigits(value, " ");

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (input && caret.current !== null && document.activeElement === input) {
      input.setSelectionRange(caret.current, caret.current);
    }
    caret.current = null;
  });

  return (
    <Input
      {...props}
      ref={(node) => {
        inputRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={shown}
      onChange={(event) => {
        const raw = event.target.value;
        const before = (raw.slice(0, event.target.selectionStart ?? raw.length).match(/\d/g) ?? [])
          .length;
        const all = raw.replace(/\D/g, "");
        const trimmed = all.replace(/^0+/, "");
        const digits = trimmed.slice(0, MONEY_MAX_DIGITS);
        // Dropped leading zeros were before the cursor too.
        const kept = Math.min(Math.max(before - (all.length - trimmed.length), 0), digits.length);
        const next = groupDigits(digits, " ");
        const position = afterDigit(next, kept);
        if (digits === value) {
          // Nothing to re-render (a letter, or a space deleted): put the text back here.
          event.target.value = next;
          event.target.setSelectionRange(position, position);
          return;
        }
        caret.current = position;
        onChange(digits);
      }}
    />
  );
}
