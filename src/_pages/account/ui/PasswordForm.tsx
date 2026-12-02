"use client";

import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/shared/ui/alert";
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
import { Spinner } from "@/shared/ui/spinner";
import { useChangePassword } from "../api/change-password";
import { getPasswordErrorMessage } from "../model/account-error";
import {
  PASSWORD_MIN_LENGTH,
  passwordFormDefaults,
  passwordFormSchema,
  type PasswordFormValues,
} from "../model/password-form";

const FORM_ID = "password-form";

export function PasswordForm() {
  const changePassword = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: joiResolver(passwordFormSchema),
    defaultValues: passwordFormDefaults,
  });

  const onSubmit = handleSubmit((values) => {
    changePassword.mutate(values, {
      onSuccess: () => {
        reset(passwordFormDefaults);
        toast.success("Parol yangilandi");
      },
    });
  });

  const isPending = changePassword.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Parolni oʻzgartirish</CardTitle>
        <CardDescription>Xavfsizlik uchun joriy parolingizni ham kiriting.</CardDescription>
      </CardHeader>
      <CardContent>
        <form id={FORM_ID} onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {changePassword.isError ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{getPasswordErrorMessage(changePassword.error)}</AlertDescription>
              </Alert>
            ) : null}

            <Field data-invalid={!!errors.currentPassword} data-disabled={isPending}>
              <FieldLabel htmlFor="currentPassword">Joriy parol</FieldLabel>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                disabled={isPending}
                aria-invalid={!!errors.currentPassword}
                {...register("currentPassword")}
              />
              <FieldError errors={[errors.currentPassword]} />
            </Field>

            <Field data-invalid={!!errors.newPassword} data-disabled={isPending}>
              <FieldLabel htmlFor="newPassword">Yangi parol</FieldLabel>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                disabled={isPending}
                aria-invalid={!!errors.newPassword}
                {...register("newPassword")}
              />
              {errors.newPassword ? (
                <FieldError errors={[errors.newPassword]} />
              ) : (
                <FieldDescription>Kamida {PASSWORD_MIN_LENGTH} ta belgi.</FieldDescription>
              )}
            </Field>

            <Field data-invalid={!!errors.confirmPassword} data-disabled={isPending}>
              <FieldLabel htmlFor="confirmPassword">Yangi parolni takrorlang</FieldLabel>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                disabled={isPending}
                aria-invalid={!!errors.confirmPassword}
                {...register("confirmPassword")}
              />
              <FieldError errors={[errors.confirmPassword]} />
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="submit" form={FORM_ID} disabled={isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          Parolni yangilash
        </Button>
      </CardFooter>
    </Card>
  );
}
