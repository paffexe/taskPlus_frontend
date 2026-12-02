"use client";

import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import type { CurrentUserDto } from "@/shared/api";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import { useUpdateProfile } from "../api/update-profile";
import { getProfileErrorMessage } from "../model/account-error";
import {
  profileFormSchema,
  toProfileFormValues,
  type ProfileFormValues,
} from "../model/profile-form";

const FORM_ID = "profile-form";

export function ProfileForm({ user }: { user: CurrentUserDto }) {
  const updateProfile = useUpdateProfile();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: joiResolver(profileFormSchema),
    defaultValues: toProfileFormValues(user),
  });

  const onSubmit = handleSubmit((values) => {
    updateProfile.mutate(values, {
      onSuccess: (updated) => {
        reset(toProfileFormValues(updated));
        toast.success("Maʼlumotlar saqlandi");
      },
    });
  });

  const isPending = updateProfile.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Shaxsiy maʼlumotlar</CardTitle>
        <CardDescription>Ismingiz va telefon raqamingizni yangilang.</CardDescription>
      </CardHeader>
      <CardContent>
        <form id={FORM_ID} onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {updateProfile.isError ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{getProfileErrorMessage(updateProfile.error)}</AlertDescription>
              </Alert>
            ) : null}

            <Field data-invalid={!!errors.fullName} data-disabled={isPending}>
              <FieldLabel htmlFor="fullName">F.I.Sh.</FieldLabel>
              <Input
                id="fullName"
                autoComplete="name"
                disabled={isPending}
                aria-invalid={!!errors.fullName}
                {...register("fullName")}
              />
              <FieldError errors={[errors.fullName]} />
            </Field>

            <Field data-invalid={!!errors.phone} data-disabled={isPending}>
              <FieldLabel htmlFor="phone">Telefon raqami</FieldLabel>
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+998 90 123 45 67"
                disabled={isPending}
                aria-invalid={!!errors.phone}
                {...register("phone")}
              />
              <FieldError errors={[errors.phone]} />
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="submit" form={FORM_ID} disabled={!isDirty || isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          Saqlash
        </Button>
      </CardFooter>
    </Card>
  );
}
