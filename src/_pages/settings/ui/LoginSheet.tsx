"use client";

import { useEffect, useId } from "react";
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
import { loginFormSchema, toLoginFormValues, type LoginFormValues } from "../model/login-form";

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
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const setCredentials = useSetUserCredentials(employee.id);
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
    const field = error ? getLoginFormError(error).field : undefined;
    if (field) setFocus(field);
  }, [error, setFocus]);

  const onSubmit = handleSubmit(async (values) => {
    // Catch a weak password here instead of a round trip to the server.
    const check = await loadPasswordStrengthChecker().catch(() => null);
    const result = check?.(values.password, [values.username, employee.fullName]);
    if (result?.weakMessage) {
      setError(
        "password",
        {
          type: "weak",
          message: translateWeakPasswordMessage(result.weakMessage),
        },
        { shouldFocus: true },
      );
      return;
    }

    setCredentials.mutate(
      { username: values.username, password: values.password },
      {
        onSuccess: (card) => {
          toast.success(employee.hasLogin ? "Login yangilandi" : "Login berildi", {
            description: `${card.fullName}: ${card.username}. Login va parolni xodimga yetkazing.`,
          });
          onDone();
        },
        onError: (failure) => {
          const { field, message } = getLoginFormError(failure);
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
          {employee.hasLogin ? "Login yoki parolni oʻzgartirish" : "Login berish"}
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
            <FieldLabel htmlFor="employee-login-username">Login</FieldLabel>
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
              <FieldDescription>Lotin harflari, raqamlar va . _ - belgilari.</FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.password} data-disabled={isPending}>
            <FieldLabel htmlFor="employee-login-password">
              {employee.hasLogin ? "Yangi parol" : "Parol"}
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
              <FieldDescription>Kamida {PASSWORD_MIN_LENGTH} ta belgi.</FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.confirmPassword} data-disabled={isPending}>
            <FieldLabel htmlFor="employee-login-confirm">Parolni takrorlang</FieldLabel>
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
              <FieldDescription className="text-success">Parollar mos keladi</FieldDescription>
            ) : null}
          </Field>

          <Alert>
            <InfoIcon />
            <AlertTitle>
              {employee.hasLogin
                ? "Xodim qayta kirishi kerak boʻladi"
                : "Login va parolni xodimga yetkazing"}
            </AlertTitle>
            <AlertDescription>
              {employee.hasLogin
                ? "Saqlangach, u barcha qurilmalardan chiqariladi. Yangi login va parolni unga oʻzingiz yetkazing."
                : "Xodim saytga shu login va parol bilan kiradi. Keyin parolni “Mening hisobim” sahifasida oʻzi oʻzgartira oladi."}
            </AlertDescription>
          </Alert>
        </FieldGroup>
      </form>

      <SheetFooter className="flex-row justify-end border-t">
        <Button variant="outline" disabled={isPending} onClick={onDone}>
          Bekor qilish
        </Button>
        <Button type="submit" form={formId} disabled={isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {employee.hasLogin ? "Saqlash" : "Login berish"}
        </Button>
      </SheetFooter>
    </>
  );
}
