"use client"

import * as React from "react"

import {
  formatPhoneDigits,
  normalizePhoneDigits,
  UZ_PHONE_PREFIX,
} from "@/shared/lib/phone"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/shared/ui/input-group"

type PhoneInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "onChange"
> & {
  /** The 9 digits after +998, spaced as typed: "90 123 45 67". */
  value: string
  onChange: (value: string) => void
}

/** Position in `formatted` right after its `count`-th digit. */
function caretAfterDigits(formatted: string, count: number): number {
  if (count <= 0) return 0
  let seen = 0
  for (let index = 0; index < formatted.length; index++) {
    if (/\d/.test(formatted[index]) && ++seen === count) return index + 1
  }
  return formatted.length
}

/**
 * Uzbek phone field: a fixed "+998" in front and the rest spaced "90 123 45 67" while
 * typing. Keeps the cursor in place when digits are added or removed in the middle.
 */
function PhoneInput({ value, onChange, className, ref, ...props }: PhoneInputProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const pendingCaret = React.useRef<number | null>(null)

  React.useLayoutEffect(() => {
    const input = inputRef.current
    if (pendingCaret.current === null || !input || input !== document.activeElement) return
    input.setSelectionRange(pendingCaret.current, pendingCaret.current)
    pendingCaret.current = null
  }, [value])

  const setRefs = (element: HTMLInputElement | null) => {
    inputRef.current = element
    if (typeof ref === "function") ref(element)
    else if (ref) ref.current = element
  }

  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <InputGroupText className="text-foreground tabular-nums">{UZ_PHONE_PREFIX}</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        ref={setRefs}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="90 123 45 67"
        className="tabular-nums"
        value={value}
        onChange={(event) => {
          const raw = event.target.value
          const digits = normalizePhoneDigits(raw)
          const formatted = formatPhoneDigits(digits)
          // Keep the cursor after the same digit it followed before reformatting
          // (a pasted country code is dropped, so count from the end in that case).
          const caret = event.target.selectionStart ?? raw.length
          const rawDigits = raw.replace(/\D/g, "")
          const digitsAfterCaret = raw.slice(caret).replace(/\D/g, "").length
          const digitsBefore =
            rawDigits.length > digits.length
              ? digits.length - Math.min(digitsAfterCaret, digits.length)
              : raw.slice(0, caret).replace(/\D/g, "").length
          pendingCaret.current = caretAfterDigits(formatted, digitsBefore)
          onChange(formatted)
        }}
        {...props}
      />
    </InputGroup>
  )
}

export { PhoneInput }
