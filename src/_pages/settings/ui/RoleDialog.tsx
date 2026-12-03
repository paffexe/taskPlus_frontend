"use client";

import { useEffect, useId, useState, type ChangeEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert, LockIcon, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { permissionQueries, type AuthUserDto, type RoleDto } from "@/shared/api";
import {
  SUPER_ADMIN_ROLE,
  canChangePermission,
  getRoleLabel,
  hasPermission,
  toActor,
} from "@/shared/auth";
import { cn } from "@/shared/lib/cn";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { PermissionMatrix, PermissionMatrixSkeleton } from "@/shared/ui/permission-matrix";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useCreateRole, useSaveRole } from "../api/roles";
import { getRoleFormError } from "../model/role-error";
import {
  ROLE_DESCRIPTION_MAX_LENGTH,
  ROLE_KEY_MAX_LENGTH,
  ROLE_NAME_MAX_LENGTH,
  emptyRoleFormValues,
  roleFormSchema,
  suggestRoleKey,
  toCreateRoleDto,
  toRoleFormValues,
  toUpdateRoleDto,
  type RoleFormValues,
} from "../model/role-form";
import { rolePermissionsLockReason, toRoleActor } from "../model/role-rules";

/** What the dialog is open for: a new role, or an existing one (edited or only viewed). */
export type RoleDialogTarget = { mode: "create" } | { mode: "edit"; role: RoleDto };

type RoleDialogProps = {
  target: RoleDialogTarget | null;
  currentUser: AuthUserDto;
  onOpenChange: (open: boolean) => void;
};

/** Create a role, or edit one: name, description and its permissions (handoff §6). */
export function RoleDialog({ target, currentUser, onOpenChange }: RoleDialogProps) {
  // Leaving the dialog while a save is on its way would hide its result.
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={target !== null} onOpenChange={(open) => (open || !busy) && onOpenChange(open)}>
      {/* Header and footer stay put; only the form scrolls. */}
      <DialogContent className="max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-3xl">
        {/* Mounted per opening, so each one starts from the saved role. */}
        {target ? (
          <RoleForm
            key={target.mode === "edit" ? target.role.id : "new"}
            target={target}
            currentUser={currentUser}
            onBusyChange={setBusy}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function RoleForm({
  target,
  currentUser,
  onBusyChange,
  onDone,
}: {
  target: RoleDialogTarget;
  currentUser: AuthUserDto;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const role = target.mode === "edit" ? target.role : null;
  const actor = toRoleActor(currentUser, toActor(currentUser));
  const permissions = currentUser.permissions;

  // Archived roles are read-only until restored (the backend refuses edits).
  const canEdit = role
    ? hasPermission(permissions, "roles.update") && !role.archivedAt
    : hasPermission(permissions, "roles.create");
  const permissionsLock = role ? rolePermissionsLockReason(actor, role) : null;
  const canEditPermissions = canEdit && !permissionsLock;
  const isSuperAdminRole = role?.key === SUPER_ADMIN_ROLE;

  const createRole = useCreateRole();
  const saveRole = useSaveRole(role?.id ?? 0);
  const mutation = role ? saveRole : createRole;
  const isPending = mutation.isPending;
  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  const savedKeys = role?.permissions ?? [];
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(savedKeys));
  const permissionsChanged =
    selected.size !== savedKeys.length || savedKeys.some((key) => !selected.has(key));

  const catalogue = useQuery(permissionQueries.catalogue());

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    getValues,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<RoleFormValues>({
    resolver: joiResolver(roleFormSchema),
    defaultValues: role ? toRoleFormValues(role) : emptyRoleFormValues,
  });

  // A new role's key follows its name until the admin types a key of their own.
  const [keyEdited, setKeyEdited] = useState(false);
  const nameField = register("name", {
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      if (role || keyEdited) return;
      setValue("key", suggestRoleKey(event.target.value), {
        shouldValidate: !!errors.key,
      });
    },
  });
  const keyField = register("key", {
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      // Cleared: go back to following the name.
      setKeyEdited(event.target.value !== "");
    },
  });

  // Focus the field a server error is about once the inputs are enabled again.
  const { error } = mutation;
  useEffect(() => {
    const field = error ? getRoleFormError(error).field : undefined;
    if (field) setFocus(field);
  }, [error, setFocus]);

  const onChange = (keys: string[], on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      for (const key of keys) {
        if (on) next.add(key);
        else next.delete(key);
      }
      return next;
    });

  const onSubmit = handleSubmit((values) => {
    const onError = (failure: unknown) => {
      const { field, message } = getRoleFormError(failure);
      setError(field ?? "root", { type: "server", message });
    };

    if (!role) {
      createRole.mutate(toCreateRoleDto(values, selected), {
        onSuccess: (created) => {
          toast.success("Rol yaratildi", {
            description: getRoleLabel(created.key, created.name),
          });
          onDone();
        },
        onError,
      });
      return;
    }

    const details = toUpdateRoleDto(values, dirtyFields);
    const permissionKeys =
      canEditPermissions && permissionsChanged ? [...selected].sort() : undefined;
    if (!details && !permissionKeys) {
      onDone();
      return;
    }
    saveRole.mutate(
      { details, permissionKeys },
      {
        onSuccess: (saved) => {
          const name = saved ? getRoleLabel(saved.key, saved.name) : getValues("name");
          toast.success("Rol saqlandi", { description: name });
          onDone();
        },
        onError,
      },
    );
  });

  const changed = isDirty || (canEditPermissions && permissionsChanged);
  const title = !role ? "Yangi rol" : canEdit ? "Rolni tahrirlash" : "Rol";

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-2">
          {title}
          {role?.isSystem ? <Badge variant="secondary">Tizim roli</Badge> : null}
          {role?.archivedAt ? <Badge variant="outline">Arxivda</Badge> : null}
        </DialogTitle>
        <DialogDescription>
          {!role
            ? "Rol bir nechta ruxsatni birdaniga beradi. Uni xodim kartasida xodimga biriktirasiz."
            : role.archivedAt
              ? "Arxivdagi rolni oʻzgartirish uchun avval uni tiklang."
              : !canEdit
                ? "Rollarni oʻzgartirish uchun sizda ruxsat yoʻq."
                : `${role.activeUserCount} ta xodimda bor. Oʻzgarishlar ularning barchasiga taʼsir qiladi.`}
        </DialogDescription>
      </DialogHeader>

      <form id={formId} onSubmit={onSubmit} noValidate className="-mx-4 overflow-y-auto px-4 pb-1">
        <FieldGroup>
          {errors.root?.message ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!errors.name} data-disabled={!canEdit || isPending}>
              <FieldLabel htmlFor="role-name">Nomi</FieldLabel>
              <Input
                id="role-name"
                autoComplete="off"
                maxLength={ROLE_NAME_MAX_LENGTH}
                disabled={!canEdit || isPending}
                aria-invalid={!!errors.name}
                autoFocus={canEdit}
                {...nameField}
              />
              {errors.name ? <FieldError errors={[errors.name]} /> : null}
            </Field>

            <Field data-invalid={!!errors.key} data-disabled={!!role || isPending}>
              <FieldLabel htmlFor="role-key">Kalit</FieldLabel>
              <Input
                id="role-key"
                className={cn("font-mono", role && "bg-muted text-muted-foreground")}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={ROLE_KEY_MAX_LENGTH}
                // A role's key is fixed once created (the backend has no way to change it).
                readOnly={!!role}
                disabled={isPending}
                aria-invalid={!!errors.key}
                {...keyField}
              />
              {errors.key ? (
                <FieldError errors={[errors.key]} />
              ) : (
                <FieldDescription>
                  {role
                    ? "Tizimdagi nomi — oʻzgarmaydi."
                    : "Tizimdagi nomi: lotin harflari, raqamlar va _ . Keyin oʻzgarmaydi."}
                </FieldDescription>
              )}
            </Field>
          </div>

          <Field data-invalid={!!errors.description} data-disabled={!canEdit || isPending}>
            <FieldLabel htmlFor="role-description">Tavsif</FieldLabel>
            <Textarea
              id="role-description"
              rows={2}
              maxLength={ROLE_DESCRIPTION_MAX_LENGTH}
              placeholder="Bu rol kimlar uchun va nimalarga ruxsat beradi"
              disabled={!canEdit || isPending}
              aria-invalid={!!errors.description}
              {...register("description")}
            />
            {errors.description ? <FieldError errors={[errors.description]} /> : null}
          </Field>

          <FieldSeparator />

          <FieldSet>
            <FieldLegend className="flex w-full flex-wrap items-center justify-between gap-2">
              Ruxsatlar
              <span className="text-sm font-normal text-muted-foreground tabular-nums">
                {isSuperAdminRole ? "barchasi" : `${selected.size} ta tanlangan`}
              </span>
            </FieldLegend>
            {canEdit && permissionsLock ? (
              <Alert>
                {isSuperAdminRole ? <ShieldCheck /> : <LockIcon />}
                <AlertDescription>{permissionsLock}</AlertDescription>
              </Alert>
            ) : null}
            {catalogue.isPending ? (
              <PermissionMatrixSkeleton />
            ) : catalogue.isError ? (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertDescription className="flex flex-wrap items-center gap-2">
                  Ruxsatlar roʻyxatini yuklab boʻlmadi.
                  <Button variant="link" className="h-auto p-0" onClick={() => catalogue.refetch()}>
                    Qayta urinish
                  </Button>
                </AlertDescription>
              </Alert>
            ) : (
              <PermissionMatrix
                catalogue={catalogue.data}
                idPrefix="role-permission"
                bulk={canEditPermissions}
                disabled={isPending}
                lockedHint="Sizda yoʻq ruxsatni rolga qoʻsha yoki olib tashlay olmaysiz"
                getState={(key) => {
                  if (!canEditPermissions) {
                    return {
                      checked: isSuperAdminRole || selected.has(key),
                      disabled: true,
                    };
                  }
                  // Rule 2: only permissions the admin holds can be added or removed.
                  const locked = !canChangePermission(actor, key);
                  return {
                    checked: selected.has(key),
                    disabled: locked,
                    locked,
                  };
                }}
                onChange={onChange}
              />
            )}
          </FieldSet>
        </FieldGroup>
      </form>

      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={isPending}>
            {canEdit ? "Bekor qilish" : "Yopish"}
          </Button>
        </DialogClose>
        {canEdit ? (
          <Button type="submit" form={formId} disabled={isPending || (!!role && !changed)}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {role ? "Saqlash" : "Yaratish"}
          </Button>
        ) : null}
      </DialogFooter>
    </>
  );
}
