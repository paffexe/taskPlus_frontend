"use client";

import { useId, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { FULL_NAME_MAX_LENGTH } from "@/shared/lib/person-fields";
import { Input } from "@/shared/ui/input";
import { PhoneInput } from "@/shared/ui/phone-input";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { profileQueries, useUpdateProfile, type ProfileDto } from "../api/profile";
import { getProfileErrorMessage } from "../model/account-error";
import {
  createProfileFormSchema,
  toProfileFormValues,
  toUpdateProfileDto,
  type ProfileFormValues,
} from "../model/profile-form";
import { useTranslations } from "next-intl";

/** Shown only to users with `users.read` + `users.update` (see AccountContent). */
export function ProfileCard({ userId }: { userId: number }) {
  const t = useTranslations();
  const profile = useQuery(profileQueries.detail(userId));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("account.profileCard.shaxsiyMalumotlar")}</CardTitle>
        <CardDescription>{t("account.profileCard.ismingizVaTelefonRaqamingizni")}</CardDescription>
      </CardHeader>
      {profile.data ? (
        <ProfileForm userId={userId} profile={profile.data} />
      ) : profile.isError ? (
        <CardContent>
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{getProfileErrorMessage(t, profile.error)}</AlertDescription>
          </Alert>
        </CardContent>
      ) : (
        <CardContent className="flex flex-col gap-6">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </CardContent>
      )}
    </Card>
  );
}

function ProfileForm({ userId, profile }: { userId: number; profile: ProfileDto }) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const updateProfile = useUpdateProfile(userId);
  const profileFormSchema = useMemo(() => createProfileFormSchema(t), [t]);
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: joiResolver(profileFormSchema),
    defaultValues: toProfileFormValues(profile),
  });

  const onSubmit = handleSubmit((values) => {
    updateProfile.mutate(toUpdateProfileDto(values), {
      onSuccess: (saved) => {
        reset(toProfileFormValues(saved));
        toast.success(t("account.profileForm.malumotlarSaqlandi"));
      },
    });
  });

  const isPending = updateProfile.isPending;

  return (
    <>
      <CardContent>
        <form id={formId} onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {updateProfile.isError ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{getProfileErrorMessage(t, updateProfile.error)}</AlertDescription>
              </Alert>
            ) : null}

            <Field data-invalid={!!errors.fullName} data-disabled={isPending}>
              <FieldLabel htmlFor="fullName">{t("account.profileForm.fISh")}</FieldLabel>
              <Input
                id="fullName"
                autoComplete="name"
                maxLength={FULL_NAME_MAX_LENGTH}
                disabled={isPending}
                aria-invalid={!!errors.fullName}
                {...register("fullName")}
              />
              <FieldError errors={[errors.fullName]} />
            </Field>

            <Field data-invalid={!!errors.phone} data-disabled={isPending}>
              <FieldLabel htmlFor="phone">{t("common.telefonRaqami")}</FieldLabel>
              <Controller
                control={control}
                name="phone"
                render={({ field }) => (
                  <PhoneInput
                    id="phone"
                    ref={field.ref}
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={isPending}
                    aria-invalid={!!errors.phone}
                  />
                )}
              />
              <FieldError errors={[errors.phone]} />
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-end">
        <Button type="submit" form={formId} disabled={!isDirty || isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {t("common.saqlash")}
        </Button>
      </CardFooter>
    </>
  );
}
