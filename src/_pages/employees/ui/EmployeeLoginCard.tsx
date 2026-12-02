"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert, KeyRoundIcon, LogInIcon, UserXIcon } from "lucide-react";
import { toast } from "sonner";
import type { AuthUserDto } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { routes } from "@/shared/config";
import { USERNAME_MAX_LENGTH } from "@/shared/lib/credential-fields";
import {
  PASSWORD_MIN_LENGTH,
  loadPasswordStrengthChecker,
  translateWeakPasswordMessage,
} from "@/shared/lib/password-strength";
import { usePasswordStrength } from "@/shared/lib/use-password-strength";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { PasswordStrengthMeter } from "@/shared/ui/password-strength-meter";
import { Spinner } from "@/shared/ui/spinner";
import { useRemoveUserCredentials, useSetUserCredentials } from "../api/credentials";
import type { UserCardDto } from "../api/users";
import { getEmployeeActionError, getLoginFormError } from "../model/employee-error";
import { loginFormSchema, toLoginFormValues, type LoginFormValues } from "../model/login-form";

type EmployeeLoginCardProps = {
  employee: UserCardDto;
  currentUser: AuthUserDto;
};

/** The employee's website login: set, change or remove it (handoff §6). */
export function EmployeeLoginCard({ employee, currentUser }: EmployeeLoginCardProps) {
  const isSelf = currentUser.id === employee.id;
  const canManage = hasPermission(currentUser.permissions, "users.manage_credentials");
  const hasLogin = employee.hasLogin;
  // A new employee without a login: show the form straight away.
  const [editing, setEditing] = useState(!hasLogin);

  const readOnlyNote = isSelf ? (
    <>
      Oʻz loginingiz va parolingizni{" "}
      <Link href={routes.account} className="underline underline-offset-4">
        “Mening hisobim”
      </Link>{" "}
      sahifasida oʻzgartirasiz.
    </>
  ) : employee.archivedAt ? (
    "Arxivdagi xodimning loginini oʻzgartirish uchun avval uni tiklang."
  ) : !canManage ? (
    "Login berish uchun sizda ruxsat yoʻq."
  ) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Saytga kirish</CardTitle>
        <CardDescription>
          {hasLogin ? (
            <>
              Login: <span className="font-medium text-foreground">{employee.username}</span>.
              Xodim shu login va parol bilan saytga kiradi.
            </>
          ) : (
            "Xodimda login yoʻq — saytga kira olmaydi."
          )}
        </CardDescription>
      </CardHeader>

      {readOnlyNote ? (
        <CardFooter>
          <p className="text-xs text-muted-foreground">{readOnlyNote}</p>
        </CardFooter>
      ) : editing ? (
        <LoginForm
          employee={employee}
          onDone={() => setEditing(false)}
          onCancel={hasLogin ? () => setEditing(false) : undefined}
        />
      ) : (
        <CardFooter className="flex flex-wrap justify-end gap-2">
          {hasLogin ? <RemoveLoginButton employee={employee} /> : null}
          <Button variant="outline" onClick={() => setEditing(true)}>
            {hasLogin ? (
              <KeyRoundIcon data-icon="inline-start" />
            ) : (
              <LogInIcon data-icon="inline-start" />
            )}
            {hasLogin ? "Login yoki parolni oʻzgartirish" : "Login berish"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

function LoginForm({
  employee,
  onDone,
  onCancel,
}: {
  employee: UserCardDto;
  onDone: () => void;
  /** Only when there is a login already (otherwise the form is the whole card). */
  onCancel?: () => void;
}) {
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
        { type: "weak", message: translateWeakPasswordMessage(result.weakMessage) },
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

  return (
    <>
      <CardContent>
        <form id="employee-login-form" onSubmit={onSubmit} noValidate>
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

            <div className="grid gap-5 sm:grid-cols-2">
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
            </div>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {employee.hasLogin
            ? "Saqlangach, xodim barcha qurilmalardan chiqariladi."
            : "Saqlangach, login va parolni xodimga yetkazing."}
        </p>
        <div className="ml-auto flex gap-2">
          {onCancel ? (
            <Button variant="ghost" disabled={isPending} onClick={onCancel}>
              Bekor qilish
            </Button>
          ) : null}
          <Button type="submit" form="employee-login-form" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Saqlash
          </Button>
        </div>
      </CardFooter>
    </>
  );
}

function RemoveLoginButton({ employee }: { employee: UserCardDto }) {
  const removeCredentials = useRemoveUserCredentials(employee.id);
  const remove = () =>
    removeCredentials.mutate(undefined, {
      onSuccess: () => toast.success("Login olib tashlandi", { description: employee.fullName }),
      onError: (error) => toast.error(getEmployeeActionError(error)),
    });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={removeCredentials.isPending}>
          {removeCredentials.isPending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <UserXIcon data-icon="inline-start" />
          )}
          Loginni olib tashlash
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Login olib tashlansinmi?</AlertDialogTitle>
          <AlertDialogDescription>
            {employee.fullName} saytga kira olmaydi va barcha qurilmalardan chiqariladi. Keyin
            yangi login berish mumkin.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={remove}>
            Olib tashlash
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
