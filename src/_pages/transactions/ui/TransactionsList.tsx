"use client";

import { useCallback, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, ShieldX } from "lucide-react";
import { transactionQueries, type TransactionSortField } from "@/entities/transaction";
import { ApiError, useSession, ERROR_KEYS } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_TRANSACTION_SORT,
  TRANSACTIONS_PAGE_SIZE,
  defaultTransactionFilters,
  hasActiveTransactionFilters,
  parseTransactionFilters,
  serializeTransactionFilters,
  toListParams,
  type TransactionFilters,
} from "../model/transaction-filters";
import { NewTransactionMenu } from "./NewTransactionMenu";
import { TransactionsSkeleton, TransactionsTable } from "./TransactionsTable";
import { TransactionsToolbar } from "./TransactionsToolbar";
import { useTranslations } from "next-intl";

/**
 * Money in and out (handoff §12): every transaction the user may see, or only the drafts
 * waiting for approval (`draftsOnly`).
 */
export function TransactionsList({ draftsOnly = false }: { draftsOnly?: boolean }) {
  const { user } = useSession();
  if (!user) return null;
  const allowed =
    hasScopedPermission(user.permissions, "transactions.read") &&
    (!draftsOnly || hasPermission(user.permissions, "transactions.approve"));
  return allowed ? (
    <List draftsOnly={draftsOnly} permissions={user.permissions} />
  ) : (
    <NoAccess />
  );
}

function List({
  draftsOnly,
  permissions,
}: {
  draftsOnly: boolean;
  permissions: readonly string[];
}) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const queryString = useSearchParams().toString();
  const filters = useMemo(() => {
    const parsed = parseTransactionFilters(new URLSearchParams(queryString));
    return draftsOnly ? { ...parsed, state: "all" as const } : parsed;
  }, [queryString, draftsOnly]);

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<TransactionFilters>) => {
      const query = serializeTransactionFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultTransactionFilters, sort: filters.sort }),
    [updateFilters, filters.sort],
  );
  const sorting = useMemo<TableSorting<TransactionSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_TRANSACTION_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  const query = useQuery(transactionQueries.list(toListParams(filters, draftsOnly)));
  const data = query.data;

  // A page past the end (old link, or its last row was approved or archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / TRANSACTIONS_PAGE_SIZE)) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  if (query.error instanceof ApiError && query.error.status === 403) return <NoAccess />;

  return (
    <div className="flex flex-col gap-4">
      <TransactionsToolbar
        filters={filters}
        draftsOnly={draftsOnly}
        onChange={updateFilters}
        onReset={resetFilters}
        actions={draftsOnly ? null : <NewTransactionMenu permissions={permissions} />}
      />
      {query.isError && !data ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("transactions.list.tranzaksiyalarniYuklabBolmadi")}</AlertTitle>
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
      ) : !data ? (
        <TransactionsSkeleton />
      ) : (
        <TransactionsTable
          items={data.items}
          permissions={permissions}
          sorting={sorting}
          draftsOnly={draftsOnly}
          filtered={hasActiveTransactionFilters(filters)}
          isUpdating={query.isPlaceholderData}
          onResetFilters={resetFilters}
        />
      )}
      {data ? (
        <ListPagination
          page={filters.page}
          pageSize={TRANSACTIONS_PAGE_SIZE}
          total={data.total}
          isUpdating={query.isPlaceholderData}
          onPageChange={(page) => {
            updateFilters({ page });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : null}
    </div>
  );
}

function NoAccess() {
  const t = useTranslations();
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldX />
        </EmptyMedia>
        <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
        <EmptyDescription>{t("transactions.noAccess.tranzaksiyalarniKorishUchunRuxsatingiz")}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
