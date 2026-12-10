"use client";

import { Controller, type UseFormReturn } from "react-hook-form";
import { FULL_NAME_MAX_LENGTH } from "@/shared/lib/person-fields";
import { numericOnChange } from "@/shared/lib/numeric-input";
import { DatePicker } from "@/shared/ui/date-picker";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { PhoneInput } from "@/shared/ui/phone-input";
import {
  TELEGRAM_ID_MAX_DIGITS,
  TEXT_MAX_LENGTH,
  type EmployeeFormValues,
} from "../model/employee-form";
import { useTranslations } from "next-intl";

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
  const t = useTranslations();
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
        <FieldLabel htmlFor={id("fullName")}>{t("employees.employeeFormFields.fullName")}</FieldLabel>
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
          <FieldLabel htmlFor={id("phone")}>{t("common.telefonRaqami")}</FieldLabel>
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
          <FieldLabel htmlFor={id("telegramId")}>{t("employees.employeeFormFields.telegramId")}</FieldLabel>
          <Input
            inputMode="numeric"
            autoComplete="off"
            {...numericFieldProps("telegramId", { maxIntegerDigits: TELEGRAM_ID_MAX_DIGITS })}
          />
          {errors.telegramId ? (
            <FieldError errors={[errors.telegramId]} />
          ) : (
            <FieldDescription>{t("employees.employeeFormFields.faqatRaqamlarUsernameEmas")}</FieldDescription>
          )}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={!!errors.department} data-disabled={disabled}>
          <FieldLabel htmlFor={id("department")}>{t("common.bolim")}</FieldLabel>
          <Input
            autoComplete="off"
            placeholder={t("employees.employeeFormFields.masalanIt")}
            maxLength={TEXT_MAX_LENGTH}
            {...fieldProps("department")}
          />
          <FieldError errors={[errors.department]} />
        </Field>
        <Field data-invalid={!!errors.position} data-disabled={disabled}>
          <FieldLabel htmlFor={id("position")}>{t("common.lavozim")}</FieldLabel>
          <Input
            autoComplete="off"
            placeholder={t("employees.employeeFormFields.masalanDasturchi")}
            maxLength={TEXT_MAX_LENGTH}
            {...fieldProps("position")}
          />
          <FieldError errors={[errors.position]} />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={!!errors.hiredAt} data-disabled={disabled}>
          <FieldLabel htmlFor={id("hiredAt")}>{t("employees.employeeFormFields.ishgaKirganSana")}</FieldLabel>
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
      </div>
    </>
  );
}
