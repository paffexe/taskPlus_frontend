"use client";

import { Controller, type UseFormReturn } from "react-hook-form";
import { FULL_NAME_MAX_LENGTH } from "@/shared/lib/person-fields";
import { numericOnChange } from "@/shared/lib/numeric-input";
import { DatePicker } from "@/shared/ui/date-picker";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/shared/ui/input-group";
import { PhoneInput } from "@/shared/ui/phone-input";
import {
  TELEGRAM_ID_MAX_DIGITS,
  TEXT_MAX_LENGTH,
  type EmployeeFormValues,
} from "../model/employee-form";

type EmployeeFormFieldsProps = {
  form: UseFormReturn<EmployeeFormValues>;
  disabled: boolean;
  /** Prefix for input ids, unique per form on the page. */
  idPrefix: string;
  autoFocus?: boolean;
};

/** Profile fields of an employee, shared by the new employee dialog and the card. */
export function EmployeeFormFields({
  form,
  disabled,
  idPrefix,
  autoFocus = false,
}: EmployeeFormFieldsProps) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const id = (name: keyof EmployeeFormValues) => `${idPrefix}-${name}`;

  const fieldProps = (name: keyof EmployeeFormValues) => ({
    id: id(name),
    disabled,
    "aria-invalid": !!errors[name],
    ...register(name),
  });
  /** Like fieldProps, but letters and symbols can't be typed or pasted in. */
  const numericFieldProps = (
    name: keyof EmployeeFormValues,
    options: Parameters<typeof numericOnChange>[1],
  ) => {
    const props = fieldProps(name);
    return { ...props, onChange: numericOnChange(props.onChange, options) };
  };

  return (
    <>
      <Field data-invalid={!!errors.fullName} data-disabled={disabled}>
        <FieldLabel htmlFor={id("fullName")}>F.I.Sh.</FieldLabel>
        <Input
          autoComplete="off"
          autoFocus={autoFocus}
          maxLength={FULL_NAME_MAX_LENGTH}
          {...fieldProps("fullName")}
        />
        <FieldError errors={[errors.fullName]} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={!!errors.phone} data-disabled={disabled}>
          <FieldLabel htmlFor={id("phone")}>Telefon raqami</FieldLabel>
          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <PhoneInput
                id={id("phone")}
                ref={field.ref}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                autoComplete="off"
                disabled={disabled}
                aria-invalid={!!errors.phone}
              />
            )}
          />
          <FieldError errors={[errors.phone]} />
        </Field>
        <Field data-invalid={!!errors.telegramId} data-disabled={disabled}>
          <FieldLabel htmlFor={id("telegramId")}>Telegram ID</FieldLabel>
          <Input
            inputMode="numeric"
            autoComplete="off"
            {...numericFieldProps("telegramId", { maxIntegerDigits: TELEGRAM_ID_MAX_DIGITS })}
          />
          {errors.telegramId ? (
            <FieldError errors={[errors.telegramId]} />
          ) : (
            <FieldDescription>Faqat raqamlar, @username emas.</FieldDescription>
          )}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={!!errors.department} data-disabled={disabled}>
          <FieldLabel htmlFor={id("department")}>Boʻlim</FieldLabel>
          <Input
            autoComplete="off"
            placeholder="Masalan, IT"
            maxLength={TEXT_MAX_LENGTH}
            {...fieldProps("department")}
          />
          <FieldError errors={[errors.department]} />
        </Field>
        <Field data-invalid={!!errors.position} data-disabled={disabled}>
          <FieldLabel htmlFor={id("position")}>Lavozim</FieldLabel>
          <Input
            autoComplete="off"
            placeholder="Masalan, dasturchi"
            maxLength={TEXT_MAX_LENGTH}
            {...fieldProps("position")}
          />
          <FieldError errors={[errors.position]} />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={!!errors.hiredAt} data-disabled={disabled}>
          <FieldLabel htmlFor={id("hiredAt")}>Ishga kirgan sana</FieldLabel>
          <Controller
            control={control}
            name="hiredAt"
            render={({ field }) => (
              <DatePicker
                id={id("hiredAt")}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                disabled={disabled}
                aria-invalid={!!errors.hiredAt}
                toYear={new Date().getFullYear() + 1}
                clearable
              />
            )}
          />
          <FieldError errors={[errors.hiredAt]} />
        </Field>
        <Field data-invalid={!!errors.defaultSharePercent} data-disabled={disabled}>
          <FieldLabel htmlFor={id("defaultSharePercent")}>Standart ulush</FieldLabel>
          <InputGroup>
            <InputGroupInput
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              {...numericFieldProps("defaultSharePercent", {
                decimals: 2,
                maxIntegerDigits: 3,
              })}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>%</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          {errors.defaultSharePercent ? (
            <FieldError errors={[errors.defaultSharePercent]} />
          ) : (
            <FieldDescription>Toʻlovlardan xodim ulushi.</FieldDescription>
          )}
        </Field>
      </div>
    </>
  );
}
