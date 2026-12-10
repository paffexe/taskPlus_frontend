"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert } from "lucide-react";
import { useSession } from "@/shared/api";
import { RETURN_TO_PARAM, routes, safeReturnPath } from "@/shared/config";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { Spinner } from "@/shared/ui/spinner";
import { useLogin } from "../api/login";
import { getLoginErrorMessage } from "../model/login-error";
import {
  LOGIN_PASSWORD_MAX_LENGTH,
  LOGIN_USERNAME_MAX_LENGTH,
  loginFormDefaults,
  createLoginFormSchema,
  type LoginFormValues,
} from "../model/login-form";
import { useTranslations } from "next-intl";

export function LoginForm() {
  const t = useTranslations();
  const router = useRouter();
  const session = useSession();
  const loginMutation = useLogin();

  const loginFormSchema = useMemo(() => createLoginFormSchema(t), [t]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: joiResolver(loginFormSchema),
    defaultValues: loginFormDefaults,
  });

  // Already signed in (valid refresh cookie), or just logged in → back to the page the user
  // was sent here from (?next=, see proxy.ts), else the dashboard. Read from `location` at
  // that moment rather than useSearchParams, which would need a Suspense boundary.
  useEffect(() => {
    if (session.status !== "authenticated") return;
    const returnTo = new URLSearchParams(window.location.search).get(RETURN_TO_PARAM);
    router.replace(safeReturnPath(returnTo) ?? routes.dashboard);
  }, [session.status, router]);

  const onSubmit = handleSubmit((values) => loginMutation.mutate(values));

  const isPending = loginMutation.isPending;

  if (session.status === "loading" || session.status === "authenticated") {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        {loginMutation.isError ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{getLoginErrorMessage(t, loginMutation.error)}</AlertDescription>
          </Alert>
        ) : null}

        <Field data-invalid={!!errors.username} data-disabled={isPending}>
          <FieldLabel htmlFor="username">{t("common.login")}</FieldLabel>
          <Input
            id="username"
            autoComplete="username"
            maxLength={LOGIN_USERNAME_MAX_LENGTH}
            autoFocus
            disabled={isPending}
            aria-invalid={!!errors.username}
            {...register("username")}
          />
          <FieldError errors={[errors.username]} />
        </Field>

        <Field data-invalid={!!errors.password} data-disabled={isPending}>
          <FieldLabel htmlFor="password">{t("login.loginForm.parol")}</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            maxLength={LOGIN_PASSWORD_MAX_LENGTH}
            disabled={isPending}
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <Field>
          <Button type="submit" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("login.loginForm.kirish")}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
