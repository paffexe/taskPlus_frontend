"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Archive, CircleAlert, PlusIcon, ShieldX } from "lucide-react";
import { rolesQueries, useSession, type AuthUserDto, type RoleDto } from "@/shared/api";
import {
  SUPER_ADMIN_ROLE,
  getRoleDescription,
  getRoleLabel,
  hasPermission,
  toActor,
} from "@/shared/auth";
import { employeesWithRoleRoute } from "@/shared/config";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ID_ASC, sortRows, type SortState } from "@/shared/lib/sorting";
import { Skeleton } from "@/shared/ui/skeleton";
import { SortableTableHead, type TableSorting } from "@/shared/ui/sortable-table-head";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { toRoleActor, type RoleActor } from "../model/role-rules";
import { RoleDialog, type RoleDialogTarget } from "./RoleDialog";
import { RoleRowActions } from "./RoleRowActions";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

type RolesView = "active" | "archived";

/** Settings → roles: list (active / archived), create, edit, archive and delete (handoff §6). */
export function RolesSettingsPage() {
  const t = useTranslations();
  const { user } = useSession();
  const [view, setView] = useState<RolesView>("active");
  const [dialog, setDialog] = useState<RoleDialogTarget | null>(null);

  // The panel shows pages only to signed-in users; the session is loaded by then.
  if (!user) return null;

  const canRead = hasPermission(user.permissions, "roles.read");
  const canCreate = hasPermission(user.permissions, "roles.create");

  return (
    <>
      <div className="flex flex-col gap-4">
        {canRead ? (
          <>
            {/* No page title: the sidebar already names the page. */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Tabs value={view} onValueChange={(value) => setView(value as RolesView)}>
                <TabsList>
                  <TabsTrigger value="active">{t("common.faol")}</TabsTrigger>
                  <TabsTrigger value="archived">
                    <Archive />
                    {t("common.arxiv")}
                  </TabsTrigger>
                </TabsList>
              </Tabs>
              {canCreate ? (
                <Button onClick={() => setDialog({ mode: "create" })}>
                  <PlusIcon data-icon="inline-start" />
                  {t("settings.rolesSettingsPage.yangiRol")}
                </Button>
              ) : null}
            </div>
            <RolesList
              view={view}
              currentUser={user}
              onOpen={(role) => setDialog({ mode: "edit", role })}
            />
          </>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ShieldX />
              </EmptyMedia>
              <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
              <EmptyDescription>{t("settings.rolesSettingsPage.rollarniKorishUchunRuxsatingiz")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
      <RoleDialog
        target={dialog}
        currentUser={user}
        onOpenChange={(open) => !open && setDialog(null)}
      />
    </>
  );
}

function RolesList({
  view,
  currentUser,
  onOpen,
}: {
  view: RolesView;
  currentUser: AuthUserDto;
  onOpen: (role: RoleDto) => void;
}) {
  const t = useTranslations();
  const query = useQuery(rolesQueries.list(view === "archived" ? "true" : "false"));

  if (query.isPending) return <RolesTableSkeleton />;
  if (query.isError) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertDescription className="flex flex-wrap items-center gap-2">
          {t("settings.rolesList.rollarniYuklabBolmadi")}<Button variant="link" className="h-auto p-0" onClick={() => query.refetch()}>
            {t("common.qaytaUrinish")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  if (query.data.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Archive />
          </EmptyMedia>
          <EmptyTitle>{view === "archived" ? t("common.arxivBosh") : t("settings.rolesList.rollarYoq")}</EmptyTitle>
          <EmptyDescription>
            {view === "archived"
              ? t("settings.rolesList.arxivlanganRollarShuYerda")
              : t("settings.rolesList.hozirchaFaolRolYoq")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const actor = toRoleActor(currentUser, toActor(currentUser));
  const canSeeEmployees = hasPermission(currentUser.permissions, "users.read");

  return (
    <RolesTable
      roles={query.data}
      actor={actor}
      permissions={currentUser.permissions}
      canSeeEmployees={canSeeEmployees}
      onOpen={onOpen}
    />
  );
}

type RoleSortField = "id" | "name" | "permissions" | "users";

/** How each column compares roles: by what the cell shows (super admin has every permission). */
const roleSortValues = (t: Translator): Record<RoleSortField, (role: RoleDto) => string | number> => ({
  id: (role) => role.id,
  name: (role) => getRoleLabel(t, role.key, role.name),
  permissions: (role) =>
    role.key === SUPER_ADMIN_ROLE ? Number.MAX_SAFE_INTEGER : role.permissions.length,
  users: (role) => role.activeUserCount,
});

function RolesTable({
  roles,
  actor,
  permissions,
  canSeeEmployees,
  onOpen,
}: {
  roles: RoleDto[];
  actor: RoleActor;
  permissions: readonly string[];
  canSeeEmployees: boolean;
  onOpen: (role: RoleDto) => void;
}) {
  const t = useTranslations();
  // Every role is on the page (the list isn't paged), so the table sorts them itself.
  const [sort, setSort] = useState<SortState<RoleSortField>>(ID_ASC);
  const sorting: TableSorting<RoleSortField> = { sort, fallback: ID_ASC, onChange: setSort };
  const rows = sortRows(roles, sort, roleSortValues(t));

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <SortableTableHead field="id" sorting={sorting} className="w-0">
              {t("common.id")}
            </SortableTableHead>
            <SortableTableHead field="name" sorting={sorting}>
              {t("common.rol")}
            </SortableTableHead>
            <SortableTableHead field="permissions" sorting={sorting} className="text-right">
              {t("common.ruxsatlar")}
            </SortableTableHead>
            <SortableTableHead field="users" sorting={sorting} className="text-right">
              {t("common.xodimlar")}
            </SortableTableHead>
            <TableHead>
              <span className="sr-only">{t("common.amallar")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((role) => {
            const label = getRoleLabel(t, role.key, role.name);
            const description = getRoleDescription(t, role.key, role.description);
            const mine = actor.roleKeys.has(role.key);
            return (
              <TableRow key={role.id}>
                <TableCell className="text-muted-foreground tabular-nums">{role.id}</TableCell>
                <TableCell className="max-w-md whitespace-normal">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className="text-left font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
                        onClick={() => onOpen(role)}
                      >
                        {label}
                      </button>
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                        {role.key}
                      </code>
                      {role.isSystem ? <Badge variant="secondary">{t("settings.rolesTable.tizim")}</Badge> : null}
                      {mine ? <Badge variant="outline">{t("settings.rolesTable.sizdaBor")}</Badge> : null}
                    </div>
                    {description ? (
                      <p className="line-clamp-2 text-sm text-muted-foreground">{description}</p>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {role.key === SUPER_ADMIN_ROLE ? t("settings.rolesTable.barchasi") : role.permissions.length}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {role.activeUserCount > 0 && canSeeEmployees && !role.archivedAt ? (
                    <Link
                      href={employeesWithRoleRoute(role.id)}
                      className="underline-offset-4 hover:underline"
                    >
                      {role.activeUserCount}
                    </Link>
                  ) : (
                    role.activeUserCount
                  )}
                </TableCell>
                <TableCell className="w-0">
                  <RoleRowActions
                    role={role}
                    actor={actor}
                    permissions={permissions}
                    onOpen={() => onOpen(role)}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

function RolesTableSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-lg border p-4" aria-busy>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-72" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
