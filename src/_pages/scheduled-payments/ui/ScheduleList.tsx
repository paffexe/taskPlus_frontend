"use client";

import { useCallback, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, ShieldX } from "lucide-react";
import { managerQueries } from "@/entities/manager";
import {
  OWED_SCHEDULE_STATUSES,
  scheduleQueries,
  type ScheduleSortField,
} from "@/entities/scheduled-payment";
import { ApiError, useSession, ERROR_KEYS } from "@/shared/api";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_SCHEDULE_SORT,
  SCHEDULE_PAGE_SIZE,
  defaultScheduleFilters,
  parseScheduleFilters,
  serializeScheduleFilters,
  toListParams,
  type ScheduleFilters,
} from "../model/schedule-filters";
import { ScheduleTable, ScheduleTableSkeleton, ScheduleTotals } from "./ScheduleTable";
import { ScheduleToolbar } from "./ScheduleToolbar";
import { useTranslations } from "next-intl";

/** Every planned payment of the orders the user may see: who owes what, and when. */
export function ScheduleList() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useSession();
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);

  const queryString = searchParams.toString();
  const filters = useMemo(
    () => parseScheduleFilters(new URLSearchParams(queryString)),
    [queryString],
  );

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<ScheduleFilters>) => {
      const query = serializeScheduleFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultScheduleFilters, sort: filters.sort }),
    [updateFilters, filters.sort],
  );
  const sorting = useMemo<TableSorting<ScheduleSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_SCHEDULE_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  const query = useQuery(scheduleQueries.list(toListParams(filters)));
  const data = query.data;

  // The manager in `?manager=`: from the rows, or from the managers one can pick.
  const managerFromRows = data?.items.find((item) => item.manager.id === filters.managerId)?.manager;
  const managerOptions = useQuery({
    ...managerQueries.options(),
    enabled: !!filters.managerId && !managerFromRows,
  });
  const managerOption = managerOptions.data?.find((option) => option.id === filters.managerId);
  const manager = managerFromRows ?? (managerOption ? { ...managerOption, active: true } : null);

  // A page past the end (old link, or the last row on it was archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / SCHEDULE_PAGE_SIZE)) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  if (query.isError && !data && query.error instanceof ApiError && query.error.status === 403) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
          <EmptyDescription>{t("scheduledPayments.scheduleList.tolovJadvaliniKorishUchun")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ScheduleToolbar
        filters={filters}
        manager={manager}
        permissions={permissions}
        onChange={updateFilters}
        onReset={resetFilters}
      />
      {data ? (
        <>
          <ScheduleTable
            items={data.items}
            permissions={permissions}
            filters={filters}
            sorting={sorting}
            isUpdating={query.isPlaceholderData}
            onResetFilters={resetFilters}
          />
          {data.items.length > 0 ? (
            <ScheduleTotals
              totals={data.totals}
              owedOnly={
                filters.statuses.length > 0 &&
                filters.statuses.every((status) => OWED_SCHEDULE_STATUSES.includes(status))
              }
            />
          ) : null}
          <ListPagination
            page={filters.page}
            pageSize={SCHEDULE_PAGE_SIZE}
            total={data.total}
            isUpdating={query.isPlaceholderData}
            onPageChange={(page) => {
              updateFilters({ page });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      ) : query.isError ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("scheduledPayments.scheduleList.tolovJadvaliniYuklabBolmadi")}</AlertTitle>
          <AlertDescription>
            {query.error instanceof ApiError ? t(ERROR_KEYS.server) : t(ERROR_KEYS.network)}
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
      ) : (
        <ScheduleTableSkeleton withToolbar={false} />
      )}
    </div>
  );
}

