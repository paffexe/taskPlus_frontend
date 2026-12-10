"use client";

import { useEffect, useId, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert, InfoIcon } from "lucide-react";
import { toast } from "sonner";
import { USERNAME_MAX_LENGTH } from "@/shared/lib/credential-fields";
import {
  PASSWORD_MIN_LENGTH,
  loadPasswordStrengthChecker,
  translateWeakPasswordMessage,
} from "@/shared/lib/password-strength";
import { usePasswordStrength } from "@/shared/lib/use-password-strength";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { PasswordStrengthMeter } from "@/shared/ui/password-strength-meter";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { Spinner } from "@/shared/ui/spinner";
import { useSetUserCredentials } from "../api/credentials";
import type { LoginUserDto } from "../api/logins";
import { getLoginFormError } from "../model/login-error";
import { createLoginFormSchema, toLoginFormValues, type LoginFormValues } from "../model/login-form";
import { useTranslations } from "next-intl";

type LoginSheetProps = {
  /** The employee whose login is being given or changed; null = closed. */
  employee: LoginUserDto | null;
  onOpenChange: (open: boolean) => void;
};

/** Side panel to give an employee a web login or change it (PUT /users/:id/credentials). */
export function LoginSheet({ employee, onOpenChange }: LoginSheetProps) {
  return (
    <Sheet open={!!employee} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        {/* A fresh form for each employee. */}
        {employee ? (
          <LoginForm key={employee.id} employee={employee} onDone={() => onOpenChange(false)} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function LoginForm({ employee, onDone }: { employee: LoginUserDto; onDone: () => void }) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const setCredentials = useSetUserCredentials(employee.id);
  const loginFormSchema = useMemo(() => createLoginFormSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    trigger,
    control,
    formState: { errors, touchedFields },
  } = useForm<LoginFormValues>({
    resolver: joiResolver(loginFormSchema),
    defaultValues: toLoginFormValues(employee.username),
  });

  const [username, password, confirmPassword] = useWatch({
    control,
    name: ["username", "password", "confirmPassword"],
  });
  // The backend checks the password against the new login and the employee's name.
  const strength = usePasswordStrength(password, [username, employee.fullName]);

  // Re-check "repeat" while typing once the user has been in that field.
  const confirmTouched = !!touchedFields.confirmPassword;
  useEffect(() => {
    if (confirmTouched) void trigger("confirmPassword");
  }, [confirmTouched, password, confirmPassword, trigger]);

  // Focus the field a server error is about once the inputs are enabled again.
  const { error } = setCredentials;
  useEffect(() => {
    const field = error ? getLoginFormError(t, error).field : undefined;
    if (field) setFocus(field);
  }, [error, setFocus, t]);

  const onSubmit = handleSubmit(async (values) => {
    // Catch a weak password here instead of a round trip to the server.
    const check = await loadPasswordStrengthChecker().catch(() => null);
    const result = check?.(values.password, [values.username, employee.fullName]);
    if (result?.weakMessage) {
      setError(
        "password",
        {
          type: "weak",
          message: translateWeakPasswordMessage(t, result.weakMessage),
        },
        { shouldFocus: true },
      );
      return;
    }

    setCredentials.mutate(
      { username: values.username, password: values.password },
      {
        onSuccess: () => {
          toast.success(employee.hasLogin ? t("settings.loginForm.loginYangilandi") : t("settings.loginForm.loginBerildi"));
          onDone();
        },
        onError: (failure) => {
          const { field, message } = getLoginFormError(t, failure);
          setError(field ?? "root", { type: "server", message });
        },
      },
    );
  });

  const isPending = setCredentials.isPending;
  const passwordsMatch = confirmPassword !== "" && confirmPassword === password;
  const job = [employee.position, employee.department].filter(Boolean).join(", ");

  return (
    <>
      <SheetHeader className="border-b">
        <SheetTitle>
          {employee.hasLogin ? t("settings.loginForm.loginYokiParolniOzgartirish") : t("common.loginBerish")}
        </SheetTitle>
        <SheetDescription>
          {job ? `${employee.fullName}, ${job}` : employee.fullName}
        </SheetDescription>
      </SheetHeader>

      <form
        id={formId}
        onSubmit={onSubmit}
        noValidate
        className="flex-1 overflow-y-auto p-4"
      >
        <FieldGroup>
          {errors.root?.message ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          ) : null}

          <Field data-invalid={!!errors.username} data-disabled={isPending}>
            <FieldLabel htmlFor="employee-login-username">{t("common.login")}</FieldLabel>
            <Input
              id="employee-login-username"
              // Not the admin's own login: keep the browser from filling it in.
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={USERNAME_MAX_LENGTH}
              disabled={isPending}
              aria-invalid={!!errors.username}
              {...register("username")}
            />
            {errors.username ? (
              <FieldError errors={[errors.username]} />
            ) : (
              <FieldDescription>{t("settings.loginForm.lotinHarflariRaqamlarVa")}</FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.password} data-disabled={isPending}>
            <FieldLabel htmlFor="employee-login-password">
              {employee.hasLogin ? t("settings.loginForm.yangiParol") : t("settings.loginForm.parol")}
            </FieldLabel>
            <PasswordInput
              id="employee-login-password"
              autoComplete="new-password"
              disabled={isPending}
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            {errors.password ? (
              <FieldError errors={[errors.password]} />
            ) : password ? (
              <PasswordStrengthMeter strength={strength} length={password.length} />
            ) : (
              <FieldDescription>{t("settings.loginForm.kamidaTaBelgi", { passwordMinLength: PASSWORD_MIN_LENGTH })}</FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.confirmPassword} data-disabled={isPending}>
            <FieldLabel htmlFor="employee-login-confirm">{t("common.parolniTakrorlang")}</FieldLabel>
            <PasswordInput
              id="employee-login-confirm"
              autoComplete="new-password"
              disabled={isPending}
              aria-invalid={!!errors.confirmPassword}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword ? (
              <FieldError errors={[errors.confirmPassword]} />
            ) : passwordsMatch ? (
              <FieldDescription className="text-success">{t("settings.loginForm.parollarMosKeladi")}</FieldDescription>
            ) : null}
          </Field>

          <Alert>
            <InfoIcon />
            <AlertTitle>
              {employee.hasLogin
                ? t("settings.loginForm.xodimQaytaKirishiKerak")
                : t("settings.loginForm.loginVaParolniXodimga")}
            </AlertTitle>
            <AlertDescription>
              {employee.hasLogin
                ? t("settings.loginForm.saqlangachUBarchaQurilmalardan")
                : t("settings.loginForm.xodimSaytgaShuLogin")}
            </AlertDescription>
          </Alert>
        </FieldGroup>
      </form>

      <SheetFooter className="flex-row justify-end border-t">
        <Button variant="outline" disabled={isPending} onClick={onDone}>
          {t("common.bekorQilish")}
        </Button>
        <Button type="submit" form={formId} disabled={isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {employee.hasLogin ? t("common.saqlash") : t("common.loginBerish")}
        </Button>
      </SheetFooter>
    </>
  );
}
