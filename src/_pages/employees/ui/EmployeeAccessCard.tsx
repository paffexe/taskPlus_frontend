"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon, CircleAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  permissionQueries,
  rolesQueries,
  type AuthUserDto,
  type PermissionGroupDto,
  type RoleDto,
} from "@/shared/api";
import {
  getPermissionLabel,
  getRoleDescription,
  getRoleLabel,
  hasPermission,
  SUPER_ADMIN_ROLE,
  canChangePermission,
  roleLockReason,
  toActor,
  type Actor,
} from "@/shared/auth";
import { cn } from "@/shared/lib/cn";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Checkbox } from "@/shared/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/shared/ui/field";
import { Separator } from "@/shared/ui/separator";
import { PermissionMatrix, PermissionMatrixSkeleton } from "@/shared/ui/permission-matrix";
import { Spinner } from "@/shared/ui/spinner";
import { useSetUserAccess } from "../api/access";
import type { UserCardDto } from "../api/users";
import { getEmployeeActionError } from "../model/employee-error";
import { useTranslations } from "next-intl";

type EmployeeAccessCardProps = {
  employee: UserCardDto;
  currentUser: AuthUserDto;
};

/** Roles and extra permissions (PUT /users/:id/access, handoff §6). */
export function EmployeeAccessCard({ employee, currentUser }: EmployeeAccessCardProps) {
  const t = useTranslations();
  const isSelf = currentUser.id === employee.id;
  const canManage = hasPermission(currentUser.permissions, "users.manage_access");
  const readOnlyReason = isSelf
    ? t("employees.employeeAccessCard.ozRolVaRuxsatlaringizni")
    : employee.archivedAt
      ? t("employees.employeeAccessCard.arxivdagiXodimningRuxsatlariniOzgartirish")
      : !canManage
        ? t("employees.employeeAccessCard.rolVaRuxsatBerish")
        : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("common.rollarVaRuxsatlar")}</CardTitle>
        <CardDescription>
          {t("employees.employeeAccessCard.xodimNimalarniKoraOlishi")}
        </CardDescription>
      </CardHeader>
      {readOnlyReason ? (
        <AccessSummary employee={employee} note={readOnlyReason} />
      ) : (
        // Start over from the saved access whenever it changes (after a save or a reload).
        <AccessEditor
          key={accessKey(employee)}
          employee={employee}
          actor={toActor(currentUser)}
          canReadRoles={hasPermission(currentUser.permissions, "roles.read")}
        />
      )}
    </Card>
  );
}

function accessKey(employee: UserCardDto): string {
  const roles = employee.roles.map((role) => role.id).sort((a, b) => a - b);
  return `${roles.join(",")}|${[...employee.extraPermissions].sort().join(",")}`;
}

// ── Read-only ────────────────────────────────────────────────────────────────

function AccessSummary({ employee, note }: { employee: UserCardDto; note: string }) {
  const t = useTranslations();
  return (
    <>
      <CardContent className="flex flex-col gap-4 text-sm">
        <div className="flex flex-col gap-2">
          <div className="font-medium">{t("common.rollar")}</div>
          {employee.roles.length ? (
            <div className="flex flex-wrap gap-1.5">
              {employee.roles.map((role) => (
                <Badge key={role.id} variant="secondary">
                  {getRoleLabel(t, role.key, role.name)}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">{t("employees.accessSummary.rolBerilmagan")}</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <div className="font-medium">{t("employees.accessSummary.qoshimchaRuxsatlar")}</div>
          {employee.extraPermissions.length ? (
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {employee.extraPermissions.map((key) => (
                <li key={key}>{getPermissionLabel(t, key)}</li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">{t("employees.accessSummary.yoq")}</p>
          )}
        </div>
        <p className="text-muted-foreground">
          {t("employees.accessSummary.jamiTaRuxsatRollar", { length: employee.effectivePermissions.length })}
        </p>
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">{note}</p>
      </CardFooter>
    </>
  );
}

// ── Editor ───────────────────────────────────────────────────────────────────

function AccessEditor({
  employee,
  actor,
  canReadRoles,
}: {
  employee: UserCardDto;
  actor: Actor;
  /** GET /roles needs `roles.read`; without it the current roles are kept as they are. */
  canReadRoles: boolean;
}) {
  const t = useTranslations();
  const roles = useQuery({ ...rolesQueries.list(), enabled: canReadRoles });
  const catalogue = useQuery(permissionQueries.catalogue());
  const setAccess = useSetUserAccess(employee.id);

  const savedRoleIds = useMemo(() => new Set(employee.roles.map((r) => r.id)), [employee.roles]);
  const savedExtras = useMemo(() => new Set(employee.extraPermissions), [employee.extraPermissions]);
  const [roleIds, setRoleIds] = useState(savedRoleIds);
  const [extras, setExtras] = useState(savedExtras);

  const dirty = !sameSet(roleIds, savedRoleIds) || !sameSet(extras, savedExtras);

  // Permissions that come with the selected roles (known only with `roles.read`).
  const fromRoles = useMemo(() => {
    const keys = new Set<string>();
    for (const role of roles.data ?? []) {
      if (roleIds.has(role.id)) role.permissions.forEach((key) => keys.add(key));
    }
    return keys;
  }, [roles.data, roleIds]);
  const selectedSuperAdmin = (roles.data ?? []).some(
    (role) => role.key === SUPER_ADMIN_ROLE && roleIds.has(role.id),
  );
  const total = roles.data ? new Set([...fromRoles, ...extras]).size : null;

  const toggle = <T,>(set: Set<T>, item: T, on: boolean) => toggleAll(set, [item], on);

  const save = () =>
    setAccess.mutate(
      { roleIds: [...roleIds], permissionKeys: [...extras] },
      { onSuccess: () => toast.success(t("employees.accessEditor.rolVaRuxsatlarSaqlandi")) },
    );
  const discard = () => {
    setRoleIds(savedRoleIds);
    setExtras(savedExtras);
    setAccess.reset();
  };

  const isPending = setAccess.isPending;

  return (
    <>
      <CardContent className="flex flex-col gap-6">
        {setAccess.isError ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{getEmployeeActionError(t, setAccess.error)}</AlertDescription>
          </Alert>
        ) : null}

        <FieldSet>
          <FieldLegend variant="label">{t("common.rollar")}</FieldLegend>
          {!canReadRoles ? (
            <RolesWithoutCatalogue employee={employee} />
          ) : roles.isPending ? (
            <PermissionMatrixSkeleton rows={4} />
          ) : roles.isError ? (
            <LoadError onRetry={() => roles.refetch()} />
          ) : (
            <FieldGroup data-slot="checkbox-group">
              {roles.data.map((role) => (
                <RoleOption
                  key={role.id}
                  role={role}
                  checked={roleIds.has(role.id)}
                  lockReason={roleLockReason(t, actor, role)}
                  disabled={isPending}
                  onChange={(on) => setRoleIds((set) => toggle(set, role.id, on))}
                />
              ))}
            </FieldGroup>
          )}
        </FieldSet>

        <Separator />

        <ExtraPermissions
          catalogue={catalogue.data}
          isLoading={catalogue.isPending}
          isError={catalogue.isError}
          onRetry={() => catalogue.refetch()}
          extras={extras}
          fromRoles={fromRoles}
          selectedSuperAdmin={selectedSuperAdmin}
          actor={actor}
          disabled={isPending}
          onChange={(keys, on) => setExtras((set) => toggleAll(set, keys, on))}
        />
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {selectedSuperAdmin
            ? t("employees.accessEditor.superAdminBarchaRuxsatlar")
            : total !== null
              ? t("employees.accessEditor.jamiTaRuxsat", { total })
              : t("employees.accessEditor.qoshimchaTaRuxsat", { size: extras.size })}
        </p>
        <div className="flex gap-2">
          {dirty ? (
            <Button variant="ghost" disabled={isPending} onClick={discard}>
              {t("common.bekorQilish")}
            </Button>
          ) : null}
          <Button disabled={!dirty || isPending} onClick={save}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("common.saqlash")}
          </Button>
        </div>
      </CardFooter>
    </>
  );
}

function RoleOption({
  role,
  checked,
  lockReason,
  disabled,
  onChange,
}: {
  role: RoleDto;
  checked: boolean;
  lockReason: string | null;
  disabled: boolean;
  onChange: (on: boolean) => void;
}) {
  const t = useTranslations();
  const id = `role-${role.id}`;
  const locked = lockReason !== null;
  const description = getRoleDescription(t, role.key, role.description);
  return (
    <Field orientation="horizontal" data-disabled={locked || disabled}>
      <Checkbox
        id={id}
        checked={checked}
        disabled={locked || disabled}
        onCheckedChange={(value) => onChange(value === true)}
      />
      <FieldContent>
        <FieldLabel htmlFor={id} className="flex flex-wrap items-center gap-2">
          {getRoleLabel(t, role.key, role.name)}
          <span className="text-xs font-normal text-muted-foreground">
            {role.key === SUPER_ADMIN_ROLE ? t("employees.roleOption.barchaRuxsatlar") : t("employees.roleOption.taRuxsat", { length: role.permissions.length })}
          </span>
        </FieldLabel>
        {lockReason ? (
          <FieldDescription>{lockReason}</FieldDescription>
        ) : description ? (
          <FieldDescription>{description}</FieldDescription>
        ) : null}
      </FieldContent>
    </Field>
  );
}

function RolesWithoutCatalogue({ employee }: { employee: UserCardDto }) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="flex flex-wrap gap-1.5">
        {employee.roles.length ? (
          employee.roles.map((role) => (
            <Badge key={role.id} variant="secondary">
              {getRoleLabel(t, role.key, role.name)}
            </Badge>
          ))
        ) : (
          <span className="text-muted-foreground">{t("employees.rolesWithoutCatalogue.rolBerilmagan")}</span>
        )}
      </div>
      <p className="text-muted-foreground">
        {t("employees.rolesWithoutCatalogue.rollarniAlmashtirishUchunRollarni")}
      </p>
    </div>
  );
}

function ExtraPermissions({
  catalogue,
  isLoading,
  isError,
  onRetry,
  extras,
  fromRoles,
  selectedSuperAdmin,
  actor,
  disabled,
  onChange,
}: {
  catalogue: PermissionGroupDto[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  extras: ReadonlySet<string>;
  fromRoles: ReadonlySet<string>;
  selectedSuperAdmin: boolean;
  actor: Actor;
  disabled: boolean;
  onChange: (keys: string[], on: boolean) => void;
}) {
  const t = useTranslations();
  // Open from the start when the employee already has extras, so they are visible.
  const [open, setOpen] = useState(extras.size > 0);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-4">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="-mx-2 justify-between px-2">
          <span className="flex items-center gap-2">
            {t("employees.extraPermissions.qoshimchaRuxsatlar")}{extras.size ? <Badge variant="secondary">{extras.size}</Badge> : null}
          </span>
          <ChevronDownIcon
            data-icon="inline-end"
            className={cn("transition-transform", open && "rotate-180")}
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-6">
        {selectedSuperAdmin ? (
          <Alert>
            <ShieldCheck />
            <AlertDescription>
              {t("employees.extraPermissions.superAdminBarchaRuxsatlarga")}
            </AlertDescription>
          </Alert>
        ) : null}
        {isLoading ? (
          <PermissionMatrixSkeleton />
        ) : isError || !catalogue ? (
          <LoadError onRetry={onRetry} />
        ) : (
          <PermissionMatrix
            catalogue={catalogue}
            idPrefix="permission"
            bulk={!selectedSuperAdmin}
            disabled={disabled}
            lockedHint={t("employees.extraPermissions.sizdaYoqRuxsatniBera")}
            getState={(key) => {
              const viaRole = fromRoles.has(key) && !extras.has(key);
              const locked = !viaRole && !canChangePermission(actor, key);
              return {
                checked: viaRole || extras.has(key) || selectedSuperAdmin,
                disabled: viaRole || locked || selectedSuperAdmin,
                locked,
                note: viaRole && !selectedSuperAdmin ? t("employees.extraPermissions.rolOrqali") : null,
              };
            }}
            onChange={onChange}
          />
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations();
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription className="flex flex-wrap items-center gap-2">
        {t("common.royxatniYuklabBolmadi")}<Button variant="link" className="h-auto p-0" onClick={onRetry}>
          {t("common.qaytaUrinish")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function toggleAll<T>(set: ReadonlySet<T>, items: readonly T[], on: boolean): Set<T> {
  const next = new Set(set);
  for (const item of items) {
    if (on) next.add(item);
    else next.delete(item);
  }
  return next;
}

function sameSet<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): boolean {
  return a.size === b.size && [...a].every((item) => b.has(item));
}
