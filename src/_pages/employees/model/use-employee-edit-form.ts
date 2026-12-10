"use client";

import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { toast } from "sonner";
import { useUpdateUser } from "../api/update-user";
import type { UserCardDto } from "../api/users";
import { getEmployeeFormError } from "./employee-error";
import {
  createEmployeeFormSchema,
  toEmployeeFormValues,
  toUpdateUserDto,
  type EmployeeFormValues,
} from "./employee-form";
import { useTranslations } from "next-intl";

/**
 * Edit form state for one employee (PATCH /users/:id), shared by the card and the edit
 * dialog on the list: sends only the changed fields and puts server errors on their field.
 */
export function useEmployeeEditForm(
  employee: UserCardDto,
  { onSaved }: { onSaved?: (saved: UserCardDto) => void } = {},
) {
  const t = useTranslations();
  const updateUser = useUpdateUser(employee.id);
  const employeeFormSchema = useMemo(() => createEmployeeFormSchema(t), [t]);
  const form = useForm<EmployeeFormValues>({
    resolver: joiResolver(employeeFormSchema),
    defaultValues: toEmployeeFormValues(employee),
  });
  const { handleSubmit, reset, setError, setFocus } = form;

  // Focus the field a server error is about once the inputs are enabled again.
  const { error } = updateUser;
  useEffect(() => {
    const field = error ? getEmployeeFormError(t, error).field : undefined;
    if (field) setFocus(field);
  }, [error, setFocus, t]);

  const onSubmit = handleSubmit((values) => {
    const dto = toUpdateUserDto(values, form.formState.dirtyFields);
    if (Object.keys(dto).length === 0) {
      reset(values);
      onSaved?.(employee);
      return;
    }
    updateUser.mutate(dto, {
      onSuccess: (saved) => {
        reset(toEmployeeFormValues(saved));
        toast.success(t("employees.useEmployeeEditForm.malumotlarSaqlandi"));
        onSaved?.(saved);
      },
      onError: (failure) => {
        const { field, message } = getEmployeeFormError(t, failure);
        setError(field ?? "root", { type: "server", message });
      },
    });
  });

  /** Back to the saved values. */
  const discard = () => {
    reset(toEmployeeFormValues(employee));
    updateUser.reset();
  };

  return { form, onSubmit, discard, isPending: updateUser.isPending };
}
