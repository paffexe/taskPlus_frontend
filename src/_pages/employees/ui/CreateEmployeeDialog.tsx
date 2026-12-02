"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { FULL_NAME_MAX_LENGTH } from "@/shared/lib/person-fields";
import { numericOnChange } from "@/shared/lib/numeric-input";
import { DatePicker } from "@/shared/ui/date-picker";
import { PhoneInput } from "@/shared/ui/phone-input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/shared/ui/input-group";
import { Spinner } from "@/shared/ui/spinner";
import { useCreateUser } from "../api/create-user";
import { getEmployeeFormError } from "../model/employee-error";
import {
  TELEGRAM_ID_MAX_DIGITS,
  TEXT_MAX_LENGTH,
  emptyEmployeeFormValues,
  employeeFormSchema,
  toCreateUserDto,
  type EmployeeFormValues,
} from "../model/employee-form";

const FORM_ID = "create-employee-form";

/** "Yangi xodim" button with the form in a dialog; shown only with `users.create`. */
export function CreateEmployeeDialog() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const createUser = useCreateUser();
  const form = useForm<EmployeeFormValues>({
    resolver: joiResolver(employeeFormSchema),
    defaultValues: emptyEmployeeFormValues,
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    control,
    formState: { errors },
  } = form;

  // Focus the field a server error is about once the inputs are enabled again.
  const { error } = createUser;
  useEffect(() => {
    const field = error ? getEmployeeFormError(error).field : undefined;
    if (field) setFocus(field);
  }, [error, setFocus]);

  if (!hasPermission(user?.permissions ?? [], "users.create")) return null;

  const isPending = createUser.isPending;

  const close = () => {
    setOpen(false);
    reset(emptyEmployeeFormValues);
    createUser.reset();
  };
  const onOpenChange = (next: boolean) => {
    if (next) setOpen(true);
    else if (!isPending) close(); // don't drop a request that is on its way
  };

  const onSubmit = handleSubmit((values) => {
    createUser.mutate(toCreateUserDto(values), {
      onSuccess: (created) => {
        toast.success("Xodim qoʻshildi", { description: created.fullName });
        close();
      },
      onError: (failure) => {
        const { field, message } = getEmployeeFormError(failure);
        setError(field ?? "root", { type: "server", message });
      },
    });
  });

  const fieldProps = (name: keyof EmployeeFormValues) => ({
    id: `employee-${name}`,
    disabled: isPending,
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon data-icon="inline-start" />
          Yangi xodim
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Yangi xodim</DialogTitle>
          <DialogDescription>
            Faqat F.I.Sh. majburiy — qolganini keyin ham toʻldirish mumkin.
          </DialogDescription>
        </DialogHeader>

        <form id={FORM_ID} onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {errors.root?.message ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            ) : null}

            <Field data-invalid={!!errors.fullName} data-disabled={isPending}>
              <FieldLabel htmlFor="employee-fullName">F.I.Sh.</FieldLabel>
              <Input
                autoComplete="off"
                autoFocus
                maxLength={FULL_NAME_MAX_LENGTH}
                {...fieldProps("fullName")}
              />
              <FieldError errors={[errors.fullName]} />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.phone} data-disabled={isPending}>
                <FieldLabel htmlFor="employee-phone">Telefon raqami</FieldLabel>
                <Controller
                  control={control}
                  name="phone"
                  render={({ field }) => (
                    <PhoneInput
                      id="employee-phone"
                      ref={field.ref}
                      name={field.name}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      autoComplete="off"
                      disabled={isPending}
                      aria-invalid={!!errors.phone}
                    />
                  )}
                />
                <FieldError errors={[errors.phone]} />
              </Field>
              <Field data-invalid={!!errors.telegramId} data-disabled={isPending}>
                <FieldLabel htmlFor="employee-telegramId">Telegram ID</FieldLabel>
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
              <Field data-invalid={!!errors.department} data-disabled={isPending}>
                <FieldLabel htmlFor="employee-department">Boʻlim</FieldLabel>
                <Input
                  autoComplete="off"
                  placeholder="Masalan, IT"
                  maxLength={TEXT_MAX_LENGTH}
                  {...fieldProps("department")}
                />
                <FieldError errors={[errors.department]} />
              </Field>
              <Field data-invalid={!!errors.position} data-disabled={isPending}>
                <FieldLabel htmlFor="employee-position">Lavozim</FieldLabel>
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
              <Field data-invalid={!!errors.hiredAt} data-disabled={isPending}>
                <FieldLabel htmlFor="employee-hiredAt">Ishga kirgan sana</FieldLabel>
                <Controller
                  control={control}
                  name="hiredAt"
                  render={({ field }) => (
                    <DatePicker
                      id="employee-hiredAt"
                      ref={field.ref}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      disabled={isPending}
                      aria-invalid={!!errors.hiredAt}
                      toYear={new Date().getFullYear() + 1}
                      clearable
                    />
                  )}
                />
                <FieldError errors={[errors.hiredAt]} />
              </Field>
              <Field data-invalid={!!errors.defaultSharePercent} data-disabled={isPending}>
                <FieldLabel htmlFor="employee-defaultSharePercent">Standart ulush</FieldLabel>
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
          </FieldGroup>
        </form>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isPending}>
              Bekor qilish
            </Button>
          </DialogClose>
          <Button type="submit" form={FORM_ID} disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Qoʻshish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
