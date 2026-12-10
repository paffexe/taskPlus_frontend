"use client";

import { useId, type ReactNode } from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { DatePicker } from "@/shared/ui/date-picker";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/shared/ui/field";
import { useTranslations } from "next-intl";

/** A date of a form ("YYYY-MM-DD", "" for none) with its label and error. */
export function DateField<T extends FieldValues>({
  control,
  name,
  label,
  optional = false,
  disabled,
  toYear,
  hint,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  /** May be left empty, and cleared. */
  optional?: boolean;
  disabled: boolean;
  toYear: number;
  hint?: ReactNode;
}) {
  const t = useTranslations();
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <Field data-invalid={!!error} data-disabled={disabled}>
          <FieldLabel htmlFor={id}>
            {label}
            {optional ? (
              <span className="font-normal text-muted-foreground"> {" "}{t("common.ixtiyoriy")}</span>
            ) : null}
          </FieldLabel>
          <DatePicker
            id={id}
            ref={field.ref}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder={t("common.dateFormat")}
            fromYear={2015}
            toYear={toYear}
            clearable={optional}
            disabled={disabled}
            aria-invalid={!!error}
          />
          {error ? (
            <FieldError errors={[error]} />
          ) : hint ? (
            <FieldDescription>{hint}</FieldDescription>
          ) : null}
        </Field>
      )}
    />
  );
}
