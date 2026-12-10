"use client";

import { useId } from "react";
import { DatePicker } from "@/shared/ui/date-picker";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/shared/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/shared/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { MAX_AFTER_ACCEPTANCE_DAYS, type DueKind, type DueValues } from "../model/planned-form";

const kinds: { value: DueKind; label: string }[] = [
  { value: "DATE", label: "Aniq sanada" },
  { value: "AFTER_ACCEPTANCE", label: "Qabul qilingandan keyin" },
];

/** "Qachon toʻlanadi": a date, or N days after the order is accepted. */
export function DueInput({
  value,
  onChange,
  error,
  disabled,
}: {
  value: DueValues;
  onChange: (value: DueValues) => void;
  error?: string;
  disabled: boolean;
}) {
  const id = useId();
  return (
    <FieldSet data-invalid={!!error} data-disabled={disabled}>
      <FieldLegend variant="label">Qachon toʻlanadi</FieldLegend>
      <RadioGroup
        value={value.kind}
        onValueChange={(kind) => onChange({ ...value, kind: kind as DueKind })}
        disabled={disabled}
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {kinds.map((kind) => (
          <label
            key={kind.value}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary"
          >
            <RadioGroupItem value={kind.value} />
            {kind.label}
          </label>
        ))}
      </RadioGroup>
      {value.kind === "DATE" ? (
        <DatePicker
          id={`${id}-date`}
          aria-label="Toʻlov sanasi"
          value={value.dueOn}
          onChange={(dueOn) => onChange({ ...value, dueOn })}
          placeholder="KK.OO.YYYY"
          fromYear={2015}
          toYear={new Date().getFullYear() + 5}
          disabled={disabled}
          aria-invalid={!!error}
        />
      ) : (
        <InputGroup className="sm:w-60">
          <InputGroupInput
            id={`${id}-days`}
            aria-label="Necha kundan keyin"
            inputMode="numeric"
            maxLength={3}
            value={value.days}
            onChange={(event) =>
              onChange({ ...value, days: event.target.value.replace(/\D/g, "") })
            }
            disabled={disabled}
            aria-invalid={!!error}
            className="tabular-nums"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>kundan keyin</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      )}
      {error ? (
        <FieldError>{error}</FieldError>
      ) : value.kind === "AFTER_ACCEPTANCE" ? (
        <FieldDescription>
          Sana buyurtma qabul qilinganda aniqlanadi (0 — oʻsha kuni, eng koʻpi{" "}
          {MAX_AFTER_ACCEPTANCE_DAYS}). Shungacha toʻlov “Qabulni kutmoqda” boʻladi.
        </FieldDescription>
      ) : null}
    </FieldSet>
  );
}
