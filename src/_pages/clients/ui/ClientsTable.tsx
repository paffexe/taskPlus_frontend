import Link from "next/link";
import { Archive, Building2, CornerDownRight, SearchX, Store } from "lucide-react";
import { hasPermission } from "@/shared/auth";
import { clientRoute, routes } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/empty";
import { Skeleton } from "@/shared/ui/skeleton";
import { SortableTableHead, type TableSorting } from "@/shared/ui/sortable-table-head";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { ClientListItem } from "../api/clients";
import {
  branchesQuery,
  hasActiveFilters,
  type ClientFilters,
  type ClientSortField,
} from "../model/client-filters";
import { ClientManagerCell } from "./ClientManagerCell";
import { ClientRowActions } from "./ClientRowActions";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** Screen-reader name of the last (buttons) column. */
const ACTIONS_COLUMN = (t: Translator) => t("clients.clientsTable.amallar");

type ClientsTableProps = {
  clients: ClientListItem[];
  permissions: readonly string[];
  filters: ClientFilters;
  sorting: TableSorting<ClientSortField>;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
  /** Empty list without filters: the first client is added from here. */
  createAction?: React.ReactNode;
};

export function ClientsTable({
  clients,
  permissions,
  filters,
  sorting,
  isUpdating,
  onResetFilters,
  createAction,
}: ClientsTableProps) {
  const t = useTranslations();
  const canChangeManager = hasPermission(permissions, "clients.update");
  const canMoveProjects = hasPermission(permissions, "projects.update");

  if (clients.length === 0) {
    return (
      <ClientsEmpty filters={filters} onResetFilters={onResetFilters} createAction={createAction} />
    );
  }

  return (
    <div
      className={cn("rounded-lg border transition-opacity", isUpdating && "opacity-60")}
      aria-busy={isUpdating}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <SortableTableHead field="id" sorting={sorting} className="w-0">
              {t("common.id")}
            </SortableTableHead>
            <SortableTableHead field="name" sorting={sorting}>
              {t("common.mijoz")}
            </SortableTableHead>
            <TableHead className="hidden sm:table-cell">{t("common.menejer")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("common.filiallar")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("common.kontaktlar")}</TableHead>
            <SortableTableHead field="createdAt" sorting={sorting} className="hidden lg:table-cell">
              {t("common.qoshilgan")}
            </SortableTableHead>
            <TableHead>
              <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.map((client) => (
            // The name link stretches over the whole row, so any click on it opens the card.
            <TableRow key={client.id} className="relative cursor-pointer">
              <TableCell className="text-muted-foreground tabular-nums">{client.id}</TableCell>
              <TableCell className="whitespace-normal">
                <ClientName client={client} />
              </TableCell>
              <TableCell className="hidden whitespace-normal sm:table-cell">
                <ClientManagerCell
                  client={client}
                  canChange={canChangeManager && !client.archivedAt}
                  canMoveProjects={canMoveProjects}
                />
              </TableCell>
              <TableCell className="hidden tabular-nums sm:table-cell">
                {client.parent || client.branchesCount === 0 ? (
                  <Muted>—</Muted>
                ) : (
                  // Above the stretched link: opens the list of this company's branches.
                  <Link
                    href={`${routes.clients}?${branchesQuery(client.id)}`}
                    className="relative z-10 underline decoration-border underline-offset-4 hover:decoration-current"
                  >
                    {t("clients.clientsTable.taFilial", { branchesCount: client.branchesCount })}
                  </Link>
                )}
              </TableCell>
              <TableCell className="hidden tabular-nums md:table-cell">
                {client.contactsCount > 0 ? client.contactsCount : <Muted>{t("common.yoq")}</Muted>}
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                {formatDate(client.createdAt)}
              </TableCell>
              <TableCell className="w-0">
                <ClientRowActions client={client} permissions={permissions} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ClientName({ client }: { client: ClientListItem }) {
  const t = useTranslations();
  const Icon = client.parent ? Store : Building2;
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className={cn(
          "hidden size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground sm:flex",
          client.parent ? "border border-dashed" : "bg-muted",
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={clientRoute(client.id)}
            className="font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {client.name}
          </Link>
          {client.archivedAt ? (
            <Badge variant="secondary">
              <Archive data-icon="inline-start" />
              {t("common.arxivda")}
            </Badge>
          ) : null}
        </div>
        {client.parent ? (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <CornerDownRight className="size-3" />
            <Link
              href={clientRoute(client.parent.id)}
              className="relative z-10 truncate underline-offset-4 hover:text-foreground hover:underline"
            >
              {client.parent.name}
            </Link>
          </span>
        ) : null}
        {/* Phones have no room for the count and manager columns: say it under the name. */}
        <span className="text-xs text-muted-foreground sm:hidden">
          {!client.parent && client.branchesCount
            ? t("clients.clientName.taFilial", { branchesCount: client.branchesCount, value: client.contactsCount ? t("clients.clientName.taKontakt", { contactsCount: client.contactsCount }) : t("clients.clientName.kontaktYoq") })
            : client.contactsCount
              ? t("clients.clientName.taKontakt", { contactsCount: client.contactsCount })
              : t("common.kontaktYoq")}
        </span>
        <span className="truncate text-xs text-muted-foreground sm:hidden">
          {client.manager
            ? t(
                client.manager.active ? "clients.clientName.menejer" : "clients.clientName.menejerLeft",
                { fullName: client.manager.fullName },
              )
            : t("clients.clientName.menejerYoq")}
        </span>
        {/* Tablets have the manager column but not the contacts one. */}
        <span className="hidden text-xs text-muted-foreground sm:inline md:hidden">
          {client.contactsCount ? t("clients.clientName.taKontakt", { contactsCount: client.contactsCount }) : t("common.kontaktYoq")}
        </span>
      </div>
    </div>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>;
}

function ClientsEmpty({
  filters,
  onResetFilters,
  createAction,
}: Pick<ClientsTableProps, "filters" | "onResetFilters" | "createAction">) {
  const t = useTranslations();
  const filtered = hasActiveFilters(filters);
  const archiveOnly =
    filters.archived === "true" &&
    !filters.search &&
    filters.level === "all" &&
    !filters.parentId &&
    !filters.managerId;

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {archiveOnly ? <Archive /> : filtered ? <SearchX /> : <Building2 />}
        </EmptyMedia>
        <EmptyTitle>
          {archiveOnly ? t("common.arxivBosh") : filtered ? t("common.hechNarsaTopilmadi") : t("clients.clientsEmpty.haliMijozlarYoq")}
        </EmptyTitle>
        <EmptyDescription>
          {archiveOnly
            ? t("clients.clientsEmpty.arxivlanganMijozlarShuYerda")
            : filtered
              ? t("clients.clientsEmpty.boshqaNomTelefonYoki")
              : t("clients.clientsEmpty.birinchiKompaniyaniQoshingNomi")}
        </EmptyDescription>
      </EmptyHeader>
      {filtered ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            {t("common.filtrlarniTozalash")}
          </Button>
        </EmptyContent>
      ) : createAction ? (
        <EmptyContent>{createAction}</EmptyContent>
      ) : null}
    </Empty>
  );
}

/** Placeholder rows while the first page loads. */
export function ClientsTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {withToolbar ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-full sm:w-80" />
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-8 w-40" />
        </div>
      ) : null}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-0">{t("common.id")}</TableHead>
              <TableHead>{t("common.mijoz")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("common.menejer")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("common.filiallar")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("common.kontaktlar")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("common.qoshilgan")}</TableHead>
              <TableHead>
                <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }, (_, row) => (
              <TableRow key={row}>
                <TableCell>
                  <Skeleton className="h-3.5 w-6" />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-lg" />
                    <Skeleton className="h-3.5 w-40" />
                  </div>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Skeleton className="h-3.5 w-28" />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Skeleton className="h-3.5 w-16" />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Skeleton className="h-3.5 w-6" />
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <Skeleton className="h-3.5 w-20" />
                </TableCell>
                <TableCell />
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
