"use client";

import { useEffect, useId, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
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
  DialogTrigger,
} from "@/shared/ui/dialog";
import { FieldGroup } from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import { useCreateUser } from "../api/create-user";
import { getEmployeeFormError } from "../model/employee-error";
import {
  emptyEmployeeFormValues,
  createEmployeeFormSchema,
  toCreateUserDto,
  type EmployeeFormValues,
} from "../model/employee-form";
import { EmployeeFormFields } from "./EmployeeFormFields";
import { useTranslations } from "next-intl";

/** "Yangi xodim" button with the form in a dialog; shown only with `users.create`. */
export function CreateEmployeeDialog() {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const router = useRouter();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const createUser = useCreateUser();
  const employeeFormSchema = useMemo(() => createEmployeeFormSchema(t), [t]);
  const form = useForm<EmployeeFormValues>({
    resolver: joiResolver(employeeFormSchema),
    defaultValues: emptyEmployeeFormValues,
  });
  const {
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors },
  } = form;

  // Focus the field a server error is about once the inputs are enabled again.
  const { error } = createUser;
  useEffect(() => {
    const field = error ? getEmployeeFormError(t, error).field : undefined;
    if (field) setFocus(field);
  }, [error, setFocus, t]);

  if (!hasPermission(user?.permissions ?? [], "users.create")) return null;

  const isPending = createUser.isPending;

  const close = () => {
    setOpen(false);
    reset(emptyEmployeeFormValues);
    createUser.reset();
  };
  const onOpenChange = (next: boolean) => {
    if (next) setOpen(true);
    else if (!isPending) close(); // don't drop a request that is on its way
  };

  const onSubmit = handleSubmit((values) => {
    createUser.mutate(toCreateUserDto(values), {
      onSuccess: (created) => {
        toast.success(t("employees.createEmployeeDialog.xodimQoshildi"));
        close();
        // Continue on the new employee's card (roles, login and the rest are set there).
        router.push(employeeRoute(created.id));
      },
      onError: (failure) => {
        const { field, message } = getEmployeeFormError(t, failure);
        setError(field ?? "root", { type: "server", message });
      },
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon data-icon="inline-start" />
          {t("employees.createEmployeeDialog.yangiXodim")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("employees.createEmployeeDialog.yangiXodim")}</DialogTitle>
          <DialogDescription>
            {t("employees.createEmployeeDialog.faqatFISh")}
          </DialogDescription>
        </DialogHeader>

        <form id={formId} onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {errors.root?.message ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            ) : null}

            <EmployeeFormFields
              form={form}
              disabled={isPending}
              idPrefix="new-employee"
              autoFocus
            />
          </FieldGroup>
        </form>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isPending}>
              {t("common.bekorQilish")}
            </Button>
          </DialogClose>
          <Button type="submit" form={formId} disabled={isPending}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("common.qoshish")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
