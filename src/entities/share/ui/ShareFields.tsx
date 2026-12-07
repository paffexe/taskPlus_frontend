"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { CURRENCIES, formatMoney, groupDigits, type Currency } from "@/shared/lib/money";
import { sanitizeNumericInput } from "@/shared/lib/numeric-input";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/shared/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/shared/ui/input-group";
import { MoneyInput } from "@/shared/ui/money-input";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  FIXED_SHARE_MODES,
  fixedShareModeLabels,
  shareKindLabels,
  type FixedShareMode,
} from "../model/share";
import { fixedShareExample, percentShareExample } from "../model/share-example";
import {
  parsePercent,
  type ShareChoice,
  type ShareFormErrors,
  type ShareFormValues,
} from "../model/share-form";

/** The order a share is set for. */
export type ShareOrder = {
  /** Null when the user may not see amounts. */
  currency: Currency | null;
  agreedAmount: string | null;
  /** The manager's usual share, in one line. */
  usual: string;
};

type ShareFieldsProps = {
  values: ShareFormValues;
  onChange: (patch: Partial<ShareFormValues>) => void;
  errors: ShareFormErrors;
  disabled: boolean;
  /** Unique per form on the page. */
  idPrefix: string;
  /** Set for an order's own share; null for an employee's usual one. */
  order: ShareOrder | null;
};

const modeHints: Record<FixedShareMode, string> = {
  PROPORTIONAL: "Mijoz yarmini toʻlasa, menejer ham ulushining yarmini oladi.",
  FIRST_PAYMENTS: "Ulush darhol beriladi. Toʻlov yetmasa, qolgani keyingisidan.",
};

/** Payment used in the percent example when there is no order amount to use. */
const EXAMPLE_PAYMENT = "10000000";

/** What share the manager gets: none, a percent, or a fixed amount, with worked examples. */
export function ShareFields({
  values,
  onChange,
  errors,
  disabled,
  idPrefix,
  order,
}: ShareFieldsProps) {
  const choices: { value: ShareChoice; label: string; hint: string }[] = [
    ...(order ? [{ value: "OWN" as const, label: "Odatdagi ulushi", hint: order.usual }] : []),
    {
      value: "NONE",
      label: shareKindLabels.NONE,
      hint: order ? "Bu buyurtmadan ulush olmaydi" : "Faqat oylik oladi",
    },
    { value: "PERCENT", label: shareKindLabels.PERCENT, hint: "Har bir toʻlovdan foiz" },
    {
      value: "FIXED",
      label: shareKindLabels.FIXED,
      hint: !order
        ? "Har bir buyurtma uchun bir xil summa"
        : order.currency
          ? `Buyurtma valyutasida: ${order.currency}`
          : "Buyurtma valyutasida",
    },
  ];

  return (
    <>
      <FieldSet>
        <FieldLegend variant="label">Ulush turi</FieldLegend>
        <RadioGroup
          value={values.choice}
          onValueChange={(value) => onChange({ choice: value as ShareChoice })}
          disabled={disabled}
          className={cn("grid-cols-1", order ? "sm:grid-cols-2" : "sm:grid-cols-3")}
        >
          {choices.map((choice) => (
            <OptionCard key={choice.value} value={choice.value} label={choice.label} hint={choice.hint} />
          ))}
        </RadioGroup>
      </FieldSet>

      {values.choice === "PERCENT" ? (
        <PercentField {...{ values, onChange, errors, disabled, idPrefix, order }} />
      ) : null}
      {values.choice === "FIXED" ? (
        <FixedFields {...{ values, onChange, errors, disabled, idPrefix, order }} />
      ) : null}
    </>
  );
}

function OptionCard({
  value,
  label,
  hint,
  children,
}: {
  value: string;
  label: string;
  hint: string;
  children?: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer flex-col gap-3 rounded-lg border px-3 py-2.5 text-sm has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary">
      <span className="flex items-start gap-3">
        <RadioGroupItem value={value} className="mt-0.5" />
        <span className="flex min-w-0 flex-col">
          <span className="font-medium">{label}</span>
          <span className="text-xs text-muted-foreground">{hint}</span>
        </span>
      </span>
      {children}
    </label>
  );
}

function PercentField({ values, onChange, errors, disabled, idPrefix, order }: ShareFieldsProps) {
  const id = `${idPrefix}-percent`;
  const percent = parsePercent(values.percent);
  return (
    <Field data-invalid={!!errors.percent} data-disabled={disabled}>
      <FieldLabel htmlFor={id}>Foiz</FieldLabel>
      <InputGroup className="max-w-40">
        <InputGroupInput
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="10"
          disabled={disabled}
          aria-invalid={!!errors.percent}
          value={values.percent}
          onChange={(event) =>
            onChange({
              percent: sanitizeNumericInput(event.target.value, { decimals: 2, maxIntegerDigits: 3 }),
            })
          }
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText>%</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      {errors.percent ? (
        <FieldError>{errors.percent}</FieldError>
      ) : percent ? (
        <FieldDescription>{percentExampleText(percent, order)}</FieldDescription>
      ) : null}
    </Field>
  );
}

function percentExampleText(percent: string, order: ShareOrder | null): string {
  if (order?.agreedAmount && order.currency) {
    const share = percentShareExample(order.agreedAmount, percent);
    return `Buyurtma toʻliq toʻlansa (${formatMoney(order.agreedAmount, order.currency)}), menejer ${formatMoney(share, order.currency)} oladi.`;
  }
  const share = percentShareExample(EXAMPLE_PAYMENT, percent);
  return `Masalan, ${formatMoney(EXAMPLE_PAYMENT, "UZS")} toʻlovdan ${formatMoney(share, "UZS")} oladi.`;
}

function FixedFields({ values, onChange, errors, disabled, idPrefix, order }: ShareFieldsProps) {
  const id = `${idPrefix}-amount`;
  // The order's own amount when it is known; else an order ten times the share.
  const total = order?.agreedAmount ?? (values.fixedAmount ? `${values.fixedAmount}0` : null);
  const currency = order ? order.currency : values.currency;
  // An amount too small to split into payments shows nothing useful.
  const example = values.fixedAmount && total && total.length > 1 ? total : null;

  return (
    <>
      <Field data-invalid={!!errors.fixedAmount} data-disabled={disabled}>
        <FieldLabel htmlFor={id}>Summa</FieldLabel>
        <div className="flex max-w-sm items-center gap-2">
          <MoneyInput
            id={id}
            value={values.fixedAmount}
            onChange={(fixedAmount) => onChange({ fixedAmount })}
            placeholder="1 000 000"
            disabled={disabled}
            aria-invalid={!!errors.fixedAmount}
          />
          {order ? (
            order.currency ? (
              <span className="text-sm text-muted-foreground">{order.currency}</span>
            ) : null
          ) : (
            <Select
              value={values.currency}
              onValueChange={(value) => onChange({ currency: value as Currency })}
              disabled={disabled}
            >
              <SelectTrigger className="w-24 shrink-0" aria-label="Valyuta">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {CURRENCIES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}
        </div>
        {errors.fixedAmount ? <FieldError>{errors.fixedAmount}</FieldError> : null}
      </Field>

      <FieldSet>
        <FieldLegend variant="label">Menejer bu pulni qachon oladi?</FieldLegend>
        {example ? (
          <FieldDescription>
            {order?.agreedAmount ? "Bu buyurtmada: " : "Misol: "}
            {currency ? formatMoney(example, currency) : groupDigits(example)} ni mijoz ikki marta
            boʻlib toʻlasa.
          </FieldDescription>
        ) : null}
        <RadioGroup
          value={values.fixedMode}
          onValueChange={(value) => onChange({ fixedMode: value as FixedShareMode })}
          disabled={disabled}
          className="grid-cols-1 sm:grid-cols-2"
        >
          {FIXED_SHARE_MODES.map((mode) => (
            <OptionCard key={mode} value={mode} label={fixedShareModeLabels[mode]} hint={modeHints[mode]}>
              {example ? (
                <PaymentsExample total={example} fixedAmount={values.fixedAmount} mode={mode} />
              ) : null}
            </OptionCard>
          ))}
        </RadioGroup>
      </FieldSet>
    </>
  );
}

/** "1-toʻlov: 4 000 000 → 400 000": what the manager gets from each payment. */
function PaymentsExample({
  total,
  fixedAmount,
  mode,
}: {
  total: string;
  fixedAmount: string;
  mode: FixedShareMode;
}) {
  return (
    <span className="mt-auto grid grid-cols-[auto_1fr_1fr] gap-x-2 gap-y-1 border-t pt-2.5 text-xs tabular-nums">
      <span />
      <span className="text-right text-muted-foreground">Mijoz toʻlaydi</span>
      <span className="text-right text-muted-foreground">Menejer oladi</span>
      {fixedShareExample(total, fixedAmount, mode).map((payment, index) => (
        <span key={index} className="contents">
          <span className="text-muted-foreground">{index + 1}-toʻlov</span>
          <span className="text-right">{groupDigits(payment.paid)}</span>
          <span className="text-right font-medium">{groupDigits(payment.share)}</span>
        </span>
      ))}
    </span>
  );
}
