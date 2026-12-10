"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Archive, GitPullRequestArrow, SearchX } from "lucide-react";
import {
  RequestAssignee,
  RequestDeadline,
  RequestStatusBadge,
  isRequestOpen,
  type RequestListItem,
  type RequestSortField,
} from "@/entities/change-request";
import { ManagerName } from "@/entities/manager";
import { hasPermission } from "@/shared/auth";
import { changeRequestRoute, clientRoute, projectRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDateOnly } from "@/shared/lib/format-date";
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
import { hasActiveRequestFilters, type RequestFilters } from "../model/request-filters";
import { RequestRowActions } from "./RequestRowActions";
import { useRequestMove } from "./RequestMoveDialog";
import { useTranslations } from "next-intl";

type RequestsTableProps = {
  requests: RequestListItem[];
  permissions: readonly string[];
  userId: number | undefined;
  filters: RequestFilters;
  sorting: TableSorting<RequestSortField>;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
  /** Empty list without filters: the first request is added from here. */
  createAction?: ReactNode;
};

export function RequestsTable({
  requests,
  permissions,
  userId,
  filters,
  sorting,
  isUpdating,
  onResetFilters,
  createAction,
}: RequestsTableProps) {
  const t = useTranslations();
  // Here rather than in each row: a finished request leaves the list while its dialog closes.
  const move = useRequestMove({ canUpdate: hasPermission(permissions, "change_requests.update") });

  return (
    <>
      {requests.length === 0 ? (
        <RequestsEmpty
          filters={filters}
          onResetFilters={onResetFilters}
          createAction={createAction}
        />
      ) : (
        <div
          className={cn("rounded-lg border transition-opacity", isUpdating && "opacity-60")}
          aria-busy={isUpdating}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead field="id" sorting={sorting} className="hidden w-0 sm:table-cell">
                  {t("common.id")}
                </SortableTableHead>
                <TableHead>{t("common.sorov")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("common.holat")}</TableHead>
                <TableHead className="hidden md:table-cell">{t("common.ijrochi")}</TableHead>
                <TableHead className="hidden lg:table-cell">{t("common.menejer")}</TableHead>
                <SortableTableHead
                  field="receivedOn"
                  sorting={sorting}
                  className="hidden xl:table-cell"
                >
                  {t("common.kelgan")}
                </SortableTableHead>
                <SortableTableHead field="deadline" sorting={sorting}>
                  {t("common.muddat")}
                </SortableTableHead>
                <TableHead>
                  <span className="sr-only">{t("common.amallar")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => (
                // The title link stretches over the whole row, so any click on it opens the page.
                <TableRow
                  key={request.id}
                  className={cn(
                    "relative cursor-pointer",
                    !isRequestOpen(request.status) && "text-muted-foreground",
                  )}
                >
                  <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                    {request.id}
                  </TableCell>
                  <TableCell className="min-w-36 whitespace-normal">
                    <RequestTitle request={request} permissions={permissions} />
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <RequestStatusBadge status={request.status} />
                  </TableCell>
                  <TableCell className="hidden whitespace-normal md:table-cell">
                    <RequestAssignee assignee={request.assignee} />
                  </TableCell>
                  <TableCell className="hidden whitespace-normal lg:table-cell">
                    <ManagerName manager={request.manager} />
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground tabular-nums xl:table-cell">
                    {formatDateOnly(request.receivedOn)}
                  </TableCell>
                  <TableCell>
                    <RequestDeadline request={request} />
                  </TableCell>
                  <TableCell className="w-0">
                    <RequestRowActions
                      request={request}
                      permissions={permissions}
                      userId={userId}
                      moving={move.busyId === request.id}
                      onMove={(to) => move.request(request, to)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {move.dialog}
    </>
  );
}

function RequestTitle({
  request,
  permissions,
}: {
  request: RequestListItem;
  permissions: readonly string[];
}) {
  const t = useTranslations();
  const archived = !!request.archivedAt || !!request.project.archivedAt || !!request.client.archivedAt;
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={changeRequestRoute(request.id)}
          className="font-medium break-words text-foreground outline-none after:absolute after:inset-0 focus-visible:underline"
        >
          {request.title}
        </Link>
        {archived ? (
          <Badge variant="secondary">
            <Archive data-icon="inline-start" />
            {request.archivedAt
              ? t("common.arxivda")
              : request.client.archivedAt
                ? t("common.mijozArxivda")
                : t("common.loyihaArxivda")}
          </Badge>
        ) : null}
      </div>
      <span className="text-xs text-muted-foreground">
        <ParentLink
          href={hasPermission(permissions, "projects.read") ? projectRoute(request.project.id) : null}
        >
          {request.project.name}
        </ParentLink>
        {", "}
        <ParentLink
          href={hasPermission(permissions, "clients.read") ? clientRoute(request.client.id) : null}
        >
          {request.client.name}
        </ParentLink>
      </span>
      {/* The status's own column is hidden on a phone. */}
      <span className="mt-1 sm:hidden">
        <RequestStatusBadge status={request.status} />
      </span>
    </div>
  );
}

/** A link above the row's own; plain text for someone who can't open that page. */
function ParentLink({ href, children }: { href: string | null; children: ReactNode }) {
  if (!href) return children;
  return (
    <Link
      href={href}
      className="relative z-10 underline-offset-4 hover:text-foreground hover:underline"
    >
      {children}
    </Link>
  );
}

function RequestsEmpty({
  filters,
  onResetFilters,
  createAction,
}: Pick<RequestsTableProps, "filters" | "onResetFilters" | "createAction">) {
  const t = useTranslations();
  const filtered = hasActiveRequestFilters(filters);
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">{filtered ? <SearchX /> : <GitPullRequestArrow />}</EmptyMedia>
        <EmptyTitle>{filtered ? t("common.hechNarsaTopilmadi") : t("changeRequests.requestsEmpty.ochiqSorovlarYoq")}</EmptyTitle>
        <EmptyDescription>
          {filtered
            ? t("changeRequests.requestsEmpty.boshqaSozBilanQidirib")
            : t("changeRequests.requestsEmpty.sorovMijozTayyorLoyihada")}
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
export function RequestsTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {withToolbar ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-full sm:w-64" />
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-8 w-42" />
          <Skeleton className="h-8 w-42" />
        </div>
      ) : null}
      <div className="flex flex-col gap-2 rounded-lg border p-4">
        {Array.from({ length: 6 }, (_, row) => (
          <Skeleton key={row} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
