"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { routes } from "@/shared/config";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/ui/input-group";
import { Spinner } from "@/shared/ui/spinner";
import { useLogin } from "../api/login";
import { getLoginErrorMessage } from "../model/login-error";
import { loginFormDefaults, loginFormSchema, type LoginFormValues } from "../model/login-form";

export function LoginForm() {
  const router = useRouter();
  const loginMutation = useLogin();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: joiResolver(loginFormSchema),
    defaultValues: loginFormDefaults,
  });

  const onSubmit = handleSubmit((values) => {
    loginMutation.mutate(values, {
      onSuccess: () => router.replace(routes.dashboard),
    });
  });

  const isPending = loginMutation.isPending;

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        {loginMutation.isError ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{getLoginErrorMessage(loginMutation.error)}</AlertDescription>
          </Alert>
        ) : null}

        <Field data-invalid={!!errors.login} data-disabled={isPending}>
          <FieldLabel htmlFor="login">Login</FieldLabel>
          <Input
            id="login"
            autoComplete="username"
            autoFocus
            disabled={isPending}
            aria-invalid={!!errors.login}
            {...register("login")}
          />
          <FieldError errors={[errors.login]} />
        </Field>

        <Field data-invalid={!!errors.password} data-disabled={isPending}>
          <FieldLabel htmlFor="password">Parol</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              disabled={isPending}
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label={showPassword ? "Parolni yashirish" : "Parolni koʻrsatish"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <FieldError errors={[errors.password]} />
        </Field>

        <Field>
          <Button type="submit" disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Kirish
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
