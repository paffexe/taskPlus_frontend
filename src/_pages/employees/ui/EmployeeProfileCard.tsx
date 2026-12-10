"use client";

import { useId } from "react";
import { CircleAlert } from "lucide-react";
import { formatDateOnly } from "@/shared/lib/format-date";
import { formatPhone } from "@/shared/lib/phone";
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
import { FieldGroup } from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import type { UserCardDto } from "../api/users";
import { useEmployeeEditForm } from "../model/use-employee-edit-form";
import { EmployeeFormFields } from "./EmployeeFormFields";
import { DetailRow } from "./EmployeeSummary";
import { useTranslations } from "next-intl";

type EmployeeProfileCardProps = {
  employee: UserCardDto;
  /** `users.update`, and the employee is not archived (the backend refuses that). */
  canEdit: boolean;
};

/** Name, contacts and job details: a form with `users.update`, read-only otherwise. */
export function EmployeeProfileCard({ employee, canEdit }: EmployeeProfileCardProps) {
  const t = useTranslations();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("employees.employeeProfileCard.shaxsiyMalumotlar")}</CardTitle>
        <CardDescription>{t("employees.employeeProfileCard.ismAloqaVaIsh")}</CardDescription>
      </CardHeader>
      {canEdit ? <ProfileForm employee={employee} /> : <ProfileDetails employee={employee} />}
    </Card>
  );
}

function ProfileDetails({ employee }: { employee: UserCardDto }) {
  const t = useTranslations();
  const empty = <span className="font-normal text-muted-foreground">—</span>;
  return (
    <CardContent>
      <dl className="flex flex-col gap-3 text-sm">
        <DetailRow label={t("employees.employeeFormFields.fullName")}>{employee.fullName}</DetailRow>
        <DetailRow label={t("common.telefonRaqami")}>
          {employee.phone ? formatPhone(employee.phone) : empty}
        </DetailRow>
        <DetailRow label={t("employees.profileDetails.telegramId")}>{employee.telegramId ?? empty}</DetailRow>
        <DetailRow label={t("common.bolim")}>{employee.department ?? empty}</DetailRow>
        <DetailRow label={t("common.lavozim")}>{employee.position ?? empty}</DetailRow>
        <DetailRow label={t("employees.profileDetails.ishgaKirganSana")}>
          {employee.hiredAt ? formatDateOnly(employee.hiredAt) : empty}
        </DetailRow>
      </dl>
    </CardContent>
  );
}

function ProfileForm({ employee }: { employee: UserCardDto }) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const { form, onSubmit, discard, isPending } = useEmployeeEditForm(employee);
  const {
    formState: { errors, isDirty },
  } = form;

  return (
    <>
      <CardContent>
        <form id={formId} onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {errors.root?.message ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            ) : null}
            <EmployeeFormFields form={form} disabled={isPending} idPrefix="employee" />
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        {isDirty ? (
          <Button
            variant="ghost"
            disabled={isPending}
            onClick={discard}
          >
            {t("common.bekorQilish")}
          </Button>
        ) : null}
        <Button type="submit" form={formId} disabled={!isDirty || isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {t("common.saqlash")}
        </Button>
      </CardFooter>
    </>
  );
}
