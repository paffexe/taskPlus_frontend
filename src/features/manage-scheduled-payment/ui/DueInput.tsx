"use client";

import { useId } from "react";
import { DatePicker } from "@/shared/ui/date-picker";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/shared/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/shared/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { MAX_AFTER_ACCEPTANCE_DAYS, type DueKind, type DueValues } from "../model/planned-form";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const kinds = (t: Translator): { value: DueKind; label: string }[] => [
  { value: "DATE", label: t("manageScheduledPayment.dueInput.aniqSanada") },
  { value: "AFTER_ACCEPTANCE", label: t("manageScheduledPayment.dueInput.qabulQilingandanKeyin") },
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
  const t = useTranslations();
  const id = useId();
  return (
    <FieldSet data-invalid={!!error} data-disabled={disabled}>
      <FieldLegend variant="label">{t("manageScheduledPayment.dueInput.qachonTolanadi")}</FieldLegend>
      <RadioGroup
        value={value.kind}
        onValueChange={(kind) => onChange({ ...value, kind: kind as DueKind })}
        disabled={disabled}
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {kinds(t).map((kind) => (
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
          aria-label={t("manageScheduledPayment.dueInput.tolovSanasi")}
          value={value.dueOn}
          onChange={(dueOn) => onChange({ ...value, dueOn })}
          placeholder={t("common.dateFormat")}
          fromYear={2015}
          toYear={new Date().getFullYear() + 5}
          disabled={disabled}
          aria-invalid={!!error}
        />
      ) : (
        <InputGroup className="sm:w-60">
          <InputGroupInput
            id={`${id}-days`}
            aria-label={t("manageScheduledPayment.dueInput.nechaKundanKeyin")}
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
            <InputGroupText>{t("manageScheduledPayment.dueInput.kundanKeyin")}</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      )}
      {error ? (
        <FieldError>{error}</FieldError>
      ) : value.kind === "AFTER_ACCEPTANCE" ? (
        <FieldDescription>
          {t("manageScheduledPayment.dueInput.sanaBuyurtmaQabulQilinganda", { maxAfterAcceptanceDays: MAX_AFTER_ACCEPTANCE_DAYS })}
        </FieldDescription>
      ) : null}
    </FieldSet>
  );
}
