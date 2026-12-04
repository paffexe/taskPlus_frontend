"use client";

import { useEffect, useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { Check, CircleAlert } from "lucide-react";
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { Spinner } from "@/shared/ui/spinner";
import { useUpdateCredentials, type UpdateCredentialsDto } from "../api/update-credentials";
import { USERNAME_MAX_LENGTH } from "@/shared/lib/credential-fields";
import {
  PASSWORD_MIN_LENGTH,
  loadPasswordStrengthChecker,
  translateWeakPasswordMessage,
} from "@/shared/lib/password-strength";
import { usePasswordStrength } from "@/shared/lib/use-password-strength";
import { PasswordStrengthMeter } from "@/shared/ui/password-strength-meter";
import { getCredentialsError } from "../model/account-error";
import {
  credentialsFormSchema,
  toCredentialsFormValues,
  type CredentialsFormValues,
} from "../model/credentials-form";

type CredentialsFormProps = {
  username: string;
  /** Used, like the username, to reject passwords made of the user's own name. */
  fullName: string;
};

export function CredentialsForm({ username, fullName }: CredentialsFormProps) {
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const updateCredentials = useUpdateCredentials();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    trigger,
    control,
    formState: { errors, touchedFields },
  } = useForm<CredentialsFormValues>({
    resolver: joiResolver(credentialsFormSchema),
    defaultValues: toCredentialsFormValues(username),
  });

  const [newUsername, newPassword, confirmPassword] = useWatch({
    control,
    name: ["username", "newPassword", "confirmPassword"],
  });
  // The same inputs the backend passes to zxcvbn: new username, current username, full name.
  const strength = usePasswordStrength(newPassword, [newUsername, username, fullName]);

  // Re-check "repeat" whenever either password changes once the user has been in that field,
  // not only on submit (the form validates on submit by default).
  const confirmTouched = !!touchedFields.confirmPassword;
  useEffect(() => {
    if (confirmTouched) void trigger("confirmPassword");
  }, [confirmTouched, newPassword, confirmPassword, trigger]);
  const passwordsMatch = confirmPassword !== "" && confirmPassword === newPassword;

  const onSubmit = handleSubmit(async (values) => {
    const dto: UpdateCredentialsDto = { currentPassword: values.currentPassword };
    if (values.username !== username) dto.username = values.username;
    if (values.newPassword) dto.newPassword = values.newPassword;

    if (!dto.username && !dto.newPassword) {
      setError("root", { message: "Yangi login yoki yangi parol kiriting." });
      return;
    }

    // Reject a weak password here instead of spending one of the 5 requests a minute.
    if (dto.newPassword) {
      const check = await loadPasswordStrengthChecker().catch(() => null);
      const result = check?.(dto.newPassword, [values.username, username, fullName]);
      if (result?.weakMessage) {
        setError(
          "newPassword",
          { type: "weak", message: translateWeakPasswordMessage(result.weakMessage) },
          { shouldFocus: true },
        );
        return;
      }
    }

    updateCredentials.mutate(dto, {
      onSuccess: (result) => {
        reset(toCredentialsFormValues(result.username));
        toast.success(dto.newPassword ? "Parol yangilandi" : "Login yangilandi", {
          description: dto.newPassword
            ? "Boshqa qurilmalardagi sessiyalar yakunlandi."
            : undefined,
        });
      },
      onError: (error) => {
        // Put the translated backend message under the field it is about.
        const { field, message } = getCredentialsError(error);
        if (field) setError(field, { type: "server", message });
        else setError("root", { type: "server", message });
      },
    });
  });

  // Focus the field the error is about once the inputs are enabled again (not in onError,
  // where they are still disabled by the pending request).
  const { error } = updateCredentials;
  useEffect(() => {
    const field = error ? getCredentialsError(error).field : undefined;
    if (field) setFocus(field);
  }, [error, setFocus]);

  const isPending = updateCredentials.isPending;
  const formError = errors.root?.message;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Login va parol</CardTitle>
        <CardDescription>
          Saytga kirish maʼlumotlarini oʻzgartiring. Parol yangilansa, boshqa qurilmalardagi
          sessiyalar yakunlanadi.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form id={formId} onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {formError ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <Field data-invalid={!!errors.username} data-disabled={isPending}>
              <FieldLabel htmlFor="username">Login</FieldLabel>
              <Input
                id="username"
                autoComplete="username"
                maxLength={USERNAME_MAX_LENGTH}
                autoCapitalize="none"
                spellCheck={false}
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

            <Field data-invalid={!!errors.newPassword} data-disabled={isPending}>
              <FieldLabel htmlFor="newPassword">Yangi parol</FieldLabel>
              <PasswordInput
                id="newPassword"
                autoComplete="new-password"
                disabled={isPending}
                aria-invalid={!!errors.newPassword}
                {...register("newPassword")}
              />
              {errors.newPassword ? (
                <FieldError errors={[errors.newPassword]} />
              ) : newPassword ? (
                <PasswordStrengthMeter strength={strength} length={newPassword.length} />
              ) : (
                <FieldDescription>
                  Kamida {PASSWORD_MIN_LENGTH} ta belgi. Oʻzgartirmasangiz, boʻsh qoldiring.
                </FieldDescription>
              )}
            </Field>

            <Field data-invalid={!!errors.confirmPassword} data-disabled={isPending}>
              <FieldLabel htmlFor="confirmPassword">Yangi parolni takrorlang</FieldLabel>
              <PasswordInput
                id="confirmPassword"
                autoComplete="new-password"
                disabled={isPending}
                aria-invalid={!!errors.confirmPassword}
                {...register("confirmPassword")}
              />
              {errors.confirmPassword ? (
                <FieldError errors={[errors.confirmPassword]} />
              ) : passwordsMatch ? (
                <FieldDescription className="flex items-center gap-1 text-success">
                  <Check aria-hidden className="size-3.5" />
                  Parollar mos keladi
                </FieldDescription>
              ) : null}
            </Field>

            <FieldSeparator />

            <Field data-invalid={!!errors.currentPassword} data-disabled={isPending}>
              <FieldLabel htmlFor="currentPassword">Joriy parol</FieldLabel>
              <PasswordInput
                id="currentPassword"
                autoComplete="current-password"
                disabled={isPending}
                aria-invalid={!!errors.currentPassword}
                {...register("currentPassword")}
              />
              {errors.currentPassword ? (
                <FieldError errors={[errors.currentPassword]} />
              ) : (
                <FieldDescription>Oʻzgarishlarni tasdiqlash uchun.</FieldDescription>
              )}
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="submit" form={formId} disabled={isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          Saqlash
        </Button>
      </CardFooter>
    </Card>
  );
}
