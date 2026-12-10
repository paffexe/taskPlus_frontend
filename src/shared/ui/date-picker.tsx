"use client"

import * as React from "react"
import { CalendarIcon } from "lucide-react"
import { ru, uz, uzCyrl } from "react-day-picker/locale"
import type { Month } from "date-fns"
import { cn } from "cn"

import { Button } from "@/shared/ui/button"
import { Calendar } from "@/shared/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover"
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/shared/i18n";

/** The calendar's month and day names for each app language. */
const dayPickerLocales: Record<Locale, typeof uz> = { uz, "uz-Cyrl": uzCyrl, ru }

/** react-day-picker's locale for an app language. */
export function getDayPickerLocale(locale: Locale): typeof uz {
  return dayPickerLocales[locale]
}

/** "2025-03-15" → local Date (no time-zone shift), or undefined for "" / invalid. */
function parseDateOnly(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return undefined
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? undefined : date
}

const pad = (part: number) => String(part).padStart(2, "0")

/** Local Date → "2025-03-15". */
function toDateOnly(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Local Date → "15.03.2025" (TZ §8.4 date format). */
function formatDisplay(date: Date): string {
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

type DatePickerProps = Omit<React.ComponentProps<typeof Button>, "value" | "onChange"> & {
  /** Date-only string "YYYY-MM-DD", or "" for no date. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Years offered in the year dropdown. */
  fromYear?: number
  toYear?: number
  /** Show a "clear" button under the calendar (for optional dates). */
  clearable?: boolean
}

/**
 * Date field: a button showing DD.MM.YYYY that opens the calendar in a popover.
 * Works with date-only strings (YYYY-MM-DD), the format the backend uses for such fields.
 */
function DatePicker({
  value,
  onChange,
  placeholder,
  fromYear = 1990,
  toYear = new Date().getFullYear() + 1,
  clearable = false,
  className,
  disabled,
  onBlur,
  ...props
}: DatePickerProps) {
  const t = useTranslations();
  const calendarLocale = getDayPickerLocale(useLocale())
  const [open, setOpen] = React.useState(false)
  const selected = parseDateOnly(value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          data-empty={!selected}
          className={cn(
            "w-full justify-start font-normal data-[empty=true]:text-muted-foreground",
            className
          )}
          // Count the field as touched when the picker closes, not when the button blurs
          // into the popover.
          onBlur={open ? undefined : onBlur}
          {...props}
        >
          <CalendarIcon data-icon="inline-start" />
          {selected ? formatDisplay(selected) : (placeholder ?? t("shared.datePicker.placeholder"))}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={calendarLocale}
          captionLayout="dropdown"
          // Browsers lack Uzbek month names in Intl ("M12"); use the locale's own.
          formatters={{
            formatMonthDropdown: (date) =>
              calendarLocale.localize.month(date.getMonth() as Month, { width: "wide" }),
          }}
          selected={selected}
          defaultMonth={selected}
          startMonth={new Date(fromYear, 0)}
          endMonth={new Date(toYear, 11)}
          onSelect={(date) => {
            onChange(date ? toDateOnly(date) : "")
            setOpen(false)
          }}
        />
        {clearable && selected ? (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                onChange("")
                setOpen(false)
              }}
            >
              {t("common.tozalash")}
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}

export { DatePicker }
