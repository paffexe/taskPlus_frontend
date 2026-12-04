"use client";

import { useId } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { employeeRoute } from "@/shared/config";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { FieldGroup } from "@/shared/ui/field";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { usersQueries, type UserCardDto } from "../api/users";
import { getEmployeeActionError } from "../model/employee-error";
import { useEmployeeEditForm } from "../model/use-employee-edit-form";
import { EmployeeFormFields } from "./EmployeeFormFields";

type EditEmployeeDialogProps = {
  employeeId: number;
  /** Shown in the title while the full card loads. */
  fullName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Edits an employee from the list without leaving it. Loads the full card when opened. */
export function EditEmployeeDialog({
  employeeId,
  fullName,
  open,
  onOpenChange,
}: EditEmployeeDialogProps) {
  const card = useQuery({ ...usersQueries.detail(employeeId), enabled: open });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Xodimni tahrirlash</DialogTitle>
          <DialogDescription>
            {fullName} ·{" "}
            <Link href={employeeRoute(employeeId)} className="underline underline-offset-4">
              Kartani ochish
            </Link>
          </DialogDescription>
        </DialogHeader>
        {/* Wait for fresh data, so a cached card from earlier doesn't fill the form. */}
        {card.data && card.isFetchedAfterMount ? (
          // Remount on another employee so the form starts from their values.
          <EditForm key={card.data.id} employee={card.data} onDone={() => onOpenChange(false)} />
        ) : card.isError ? (
          <>
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{getEmployeeActionError(card.error)}</AlertDescription>
            </Alert>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Yopish</Button>
              </DialogClose>
              <Button onClick={() => card.refetch()} disabled={card.isFetching}>
                Qayta urinish
              </Button>
            </DialogFooter>
          </>
        ) : (
          <FormSkeleton />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditForm({ employee, onDone }: { employee: UserCardDto; onDone: () => void }) {
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const { form, onSubmit, isPending } = useEmployeeEditForm(employee, { onSaved: onDone });
  const {
    formState: { errors, isDirty },
  } = form;

  return (
    <>
      <form id={formId} onSubmit={onSubmit} noValidate>
        <FieldGroup>
          {errors.root?.message ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          ) : null}
          <EmployeeFormFields form={form} disabled={isPending} idPrefix="edit-employee" autoFocus />
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={isPending}>
            Bekor qilish
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={!isDirty || isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          Saqlash
        </Button>
      </DialogFooter>
    </>
  );
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy>
      <Skeleton className="h-14" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </div>
    </div>
  );
}
