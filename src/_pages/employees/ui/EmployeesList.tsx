"use client";

import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, ShieldX } from "lucide-react";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { EMPLOYEES_PAGE_SIZE, usersQueries } from "../api/users";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_EMPLOYEE_SORT,
  defaultEmployeeFilters,
  parseEmployeeFilters,
  serializeEmployeeFilters,
  type EmployeeFilters,
  type EmployeeSortField,
} from "../model/employee-filters";
import { ListPagination } from "@/shared/ui/list-pagination";
import { EmployeesTable, EmployeesTableSkeleton } from "./EmployeesTable";
import { EmployeesToolbar } from "./EmployeesToolbar";
import { useTranslations } from "next-intl";

/** `actions`: page buttons shown at the end of the filter row. */
export function EmployeesList({ actions }: { actions?: ReactNode }) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useSession();
  const canFilterByRole = hasPermission(user?.permissions ?? [], "roles.read");

  const queryString = searchParams.toString();
  const filters = useMemo(
    () => parseEmployeeFilters(new URLSearchParams(queryString)),
    [queryString],
  );

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<EmployeeFilters>) => {
      const next = { ...filters, page: 1, ...patch };
      const query = serializeEmployeeFilters(next);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  // "Tozalash" clears search and filters; the table keeps its order.
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultEmployeeFilters, sort: filters.sort }),
    [updateFilters, filters.sort],
  );
  const sorting = useMemo<TableSorting<EmployeeSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_EMPLOYEE_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  const query = useQuery(usersQueries.list(filters));
  const data = query.data;

  // A page past the end (old link, or the last row on it was archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / EMPLOYEES_PAGE_SIZE)) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  const toolbar = (
    <EmployeesToolbar
      filters={filters}
      canFilterByRole={canFilterByRole}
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
            <EmptyDescription>{t("employees.employeesList.xodimlarRoyxatiniKorishUchun")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }
    return (
      <div className="flex flex-col gap-4">
        {toolbar}
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("employees.employeesList.xodimlarniYuklabBolmadi")}</AlertTitle>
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
          <EmployeesTable
            users={data.items}
            currentUser={user}
            filters={filters}
            sorting={sorting}
            isUpdating={query.isPlaceholderData}
            onResetFilters={resetFilters}
          />
          <ListPagination
            page={filters.page}
            pageSize={EMPLOYEES_PAGE_SIZE}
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
        <EmployeesTableSkeleton withToolbar={false} />
      )}
    </div>
  );
}
