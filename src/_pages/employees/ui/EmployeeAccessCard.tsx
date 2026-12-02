"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon, CircleAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { AuthUserDto } from "@/shared/api";
import {
  comparePermissionGroups,
  getPermissionGroupLabel,
  getPermissionLabel,
  getRoleDescription,
  getRoleLabel,
  hasPermission,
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
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { permissionQueries, useSetUserAccess, type PermissionGroupDto } from "../api/access";
import { rolesQueries, type RoleDto } from "../api/roles";
import type { UserCardDto } from "../api/users";
import {
  SUPER_ADMIN_ROLE,
  canChangePermission,
  roleLockReason,
  toActor,
  type Actor,
} from "../model/access-rules";
import { getEmployeeActionError } from "../model/employee-error";

type EmployeeAccessCardProps = {
  employee: UserCardDto;
  currentUser: AuthUserDto;
};

/** Roles and extra permissions (PUT /users/:id/access, handoff §6). */
export function EmployeeAccessCard({ employee, currentUser }: EmployeeAccessCardProps) {
  const isSelf = currentUser.id === employee.id;
  const canManage = hasPermission(currentUser.permissions, "users.manage_access");
  const readOnlyReason = isSelf
    ? "Oʻz rol va ruxsatlaringizni boshqa administrator oʻzgartiradi."
    : employee.archivedAt
      ? "Arxivdagi xodimning ruxsatlarini oʻzgartirish uchun avval uni tiklang."
      : !canManage
        ? "Rol va ruxsat berish uchun sizda ruxsat yoʻq."
        : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rollar va ruxsatlar</CardTitle>
        <CardDescription>
          Xodim nimalarni koʻra olishi va qila olishini belgilaydi. Rol bir nechta ruxsatni
          birdaniga beradi; kerak boʻlsa, alohida ruxsat ham qoʻshish mumkin.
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
  return (
    <>
      <CardContent className="flex flex-col gap-4 text-sm">
        <div className="flex flex-col gap-2">
          <div className="font-medium">Rollar</div>
          {employee.roles.length ? (
            <div className="flex flex-wrap gap-1.5">
              {employee.roles.map((role) => (
                <Badge key={role.id} variant="secondary">
                  {getRoleLabel(role.key, role.name)}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">Rol berilmagan.</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <div className="font-medium">Qoʻshimcha ruxsatlar</div>
          {employee.extraPermissions.length ? (
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {employee.extraPermissions.map((key) => (
                <li key={key}>{getPermissionLabel(key)}</li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Yoʻq.</p>
          )}
        </div>
        <p className="text-muted-foreground">
          Jami {employee.effectivePermissions.length} ta ruxsat (rollar va qoʻshimchalar).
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

  const toggle = <T,>(set: Set<T>, item: T, on: boolean) => {
    const next = new Set(set);
    if (on) next.add(item);
    else next.delete(item);
    return next;
  };

  const save = () =>
    setAccess.mutate(
      { roleIds: [...roleIds], permissionKeys: [...extras] },
      { onSuccess: (card) => toast.success("Rol va ruxsatlar saqlandi", { description: card.fullName }) },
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
            <AlertDescription>{getEmployeeActionError(setAccess.error)}</AlertDescription>
          </Alert>
        ) : null}

        <FieldSet>
          <FieldLegend variant="label">Rollar</FieldLegend>
          {!canReadRoles ? (
            <RolesWithoutCatalogue employee={employee} />
          ) : roles.isPending ? (
            <ListSkeleton rows={4} />
          ) : roles.isError ? (
            <LoadError onRetry={() => roles.refetch()} />
          ) : (
            <FieldGroup data-slot="checkbox-group">
              {roles.data.map((role) => (
                <RoleOption
                  key={role.id}
                  role={role}
                  checked={roleIds.has(role.id)}
                  lockReason={roleLockReason(actor, role)}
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
          onChange={(key, on) => setExtras((set) => toggle(set, key, on))}
        />
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {selectedSuperAdmin
            ? "Super admin — barcha ruxsatlar"
            : total !== null
              ? `Jami: ${total} ta ruxsat`
              : `Qoʻshimcha: ${extras.size} ta ruxsat`}
        </p>
        <div className="flex gap-2">
          {dirty ? (
            <Button variant="ghost" disabled={isPending} onClick={discard}>
              Bekor qilish
            </Button>
          ) : null}
          <Button disabled={!dirty || isPending} onClick={save}>
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            Saqlash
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
  const id = `role-${role.id}`;
  const locked = lockReason !== null;
  const description = getRoleDescription(role.key, role.description);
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
          {getRoleLabel(role.key, role.name)}
          <span className="text-xs font-normal text-muted-foreground">
            {role.key === SUPER_ADMIN_ROLE ? "barcha ruxsatlar" : `${role.permissions.length} ta ruxsat`}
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
  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="flex flex-wrap gap-1.5">
        {employee.roles.length ? (
          employee.roles.map((role) => (
            <Badge key={role.id} variant="secondary">
              {getRoleLabel(role.key, role.name)}
            </Badge>
          ))
        ) : (
          <span className="text-muted-foreground">Rol berilmagan.</span>
        )}
      </div>
      <p className="text-muted-foreground">
        Rollarni almashtirish uchun rollarni koʻrish ruxsati kerak. Qoʻshimcha ruxsatlarni
        oʻzgartirish mumkin.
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
  onChange: (key: string, on: boolean) => void;
}) {
  // Open from the start when the employee already has extras, so they are visible.
  const [open, setOpen] = useState(extras.size > 0);

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-4">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="-mx-2 justify-between px-2">
          <span className="flex items-center gap-2">
            Qoʻshimcha ruxsatlar
            {extras.size ? <Badge variant="secondary">{extras.size}</Badge> : null}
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
              Super admin barcha ruxsatlarga ega — qoʻshimcha ruxsat kerak emas.
            </AlertDescription>
          </Alert>
        ) : null}
        {isLoading ? (
          <ListSkeleton rows={6} />
        ) : isError || !catalogue ? (
          <LoadError onRetry={onRetry} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {[...catalogue]
              .sort((a, b) => comparePermissionGroups(a.resource, b.resource))
              .map((group) => (
              <FieldSet key={group.resource}>
                <FieldLegend variant="label">{getPermissionGroupLabel(group.resource)}</FieldLegend>
                <FieldGroup data-slot="checkbox-group" className="gap-3">
                  {group.permissions.map((permission) => {
                    const id = `permission-${permission.key}`;
                    const viaRole = fromRoles.has(permission.key) && !extras.has(permission.key);
                    const locked = !canChangePermission(actor, permission.key);
                    const off = viaRole || locked || disabled || selectedSuperAdmin;
                    return (
                      <Field key={permission.key} orientation="horizontal" data-disabled={off}>
                        <Checkbox
                          id={id}
                          checked={viaRole || extras.has(permission.key) || selectedSuperAdmin}
                          disabled={off}
                          onCheckedChange={(value) => onChange(permission.key, value === true)}
                        />
                        <FieldContent>
                          <FieldLabel htmlFor={id} className="font-normal">
                            {getPermissionLabel(permission.key, permission.description)}
                          </FieldLabel>
                          {viaRole ? (
                            <FieldDescription>Rol orqali berilgan</FieldDescription>
                          ) : locked ? (
                            <FieldDescription>Bu ruxsat sizda yoʻq</FieldDescription>
                          ) : null}
                        </FieldContent>
                      </Field>
                    );
                  })}
                </FieldGroup>
              </FieldSet>
              ))}
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-4 w-48" />
        </div>
      ))}
    </div>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription className="flex flex-wrap items-center gap-2">
        Roʻyxatni yuklab boʻlmadi.
        <Button variant="link" className="h-auto p-0" onClick={onRetry}>
          Qayta urinish
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function sameSet<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): boolean {
  return a.size === b.size && [...a].every((item) => b.has(item));
}
