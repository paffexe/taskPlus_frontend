"use client";

import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, ShieldX } from "lucide-react";
import { managerQueries } from "@/entities/manager";
import { ApiError, useSession } from "@/shared/api";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import { CLIENTS_PAGE_SIZE, clientsQueries } from "../api/clients";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_CLIENT_SORT,
  defaultClientFilters,
  parseClientFilters,
  serializeClientFilters,
  type ClientFilters,
  type ClientSortField,
} from "../model/client-filters";
import { ClientsTable, ClientsTableSkeleton } from "./ClientsTable";
import { ClientsToolbar } from "./ClientsToolbar";
import { useTranslations } from "next-intl";

/** `actions`: page buttons shown at the end of the filter row. */
export function ClientsList({ actions }: { actions?: ReactNode }) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useSession();

  const queryString = searchParams.toString();
  const filters = useMemo(
    () => parseClientFilters(new URLSearchParams(queryString)),
    [queryString],
  );

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<ClientFilters>) => {
      const query = serializeClientFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  // "Tozalash" clears search and filters; the table keeps its order.
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultClientFilters, sort: filters.sort }),
    [updateFilters, filters.sort],
  );
  const sorting = useMemo<TableSorting<ClientSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_CLIENT_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  const query = useQuery(clientsQueries.list(filters));
  const data = query.data;

  // The company named in `?parent=`: its name comes with its branches, or from its card.
  const parentFromRows = data?.items.find((item) => item.parent?.id === filters.parentId)?.parent;
  const parentCard = useQuery({
    ...clientsQueries.detail(filters.parentId ?? 0),
    enabled: !!filters.parentId && !parentFromRows,
  });
  const parentName = parentFromRows?.name ?? parentCard.data?.name ?? null;

  // The manager in `?manager=`: from the rows, or from the managers one can pick.
  const managerFromRows = data?.items.find((item) => item.manager?.id === filters.managerId)?.manager;
  const managerOptions = useQuery({
    ...managerQueries.options(),
    enabled: !!filters.managerId && !managerFromRows,
  });
  const managerOption = managerOptions.data?.find((manager) => manager.id === filters.managerId);
  const manager = managerFromRows ?? (managerOption ? { ...managerOption, active: true } : null);

  // A page past the end (old link, or the last row on it was archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / CLIENTS_PAGE_SIZE)) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  const toolbar = (
    <ClientsToolbar
      filters={filters}
      parentName={parentName}
      manager={manager}
      onChange={updateFilters}
      onReset={resetFilters}
      actions={actions}
    />
  );

  if (query.isError && !data) {
    const forbidden = query.error instanceof ApiError && query.error.status === 403;
    if (forbidden) {
      return (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShieldX />
            </EmptyMedia>
            <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
            <EmptyDescription>{t("clients.clientsList.mijozlarRoyxatiniKorishUchun")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }
    return (
      <div className="flex flex-col gap-4">
        {toolbar}
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("clients.clientsList.mijozlarniYuklabBolmadi")}</AlertTitle>
          <AlertDescription>
            {query.error instanceof ApiError
              ? t("shared.errors.server")
              : t("shared.errors.network")}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              variant="outline"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
            >
              {t("common.qaytaUrinish")}
            </Button>
          </AlertAction>
        </Alert>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {toolbar}
      {data ? (
        <>
          <ClientsTable
            clients={data.items}
            permissions={user?.permissions ?? []}
            filters={filters}
            sorting={sorting}
            isUpdating={query.isPlaceholderData}
            onResetFilters={resetFilters}
            createAction={actions}
          />
          <ListPagination
            page={filters.page}
            pageSize={CLIENTS_PAGE_SIZE}
            total={data.total}
            isUpdating={query.isPlaceholderData}
            onPageChange={(page) => {
              updateFilters({ page });
              // The buttons sit under the table: start the new page from its top.
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      ) : (
        <ClientsTableSkeleton withToolbar={false} />
      )}
    </div>
  );
}
