"use client";

import { useCallback, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, FileClock, ShieldX } from "lucide-react";
import { useTranslations } from "next-intl";
import { auditLogQueries } from "@/entities/audit-log";
import { ApiError, ERROR_KEYS, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { cn } from "@/shared/lib/cn";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import { Skeleton } from "@/shared/ui/skeleton";
import { AuditEntryList } from "@/widgets/audit-log";
import {
  AUDIT_PAGE_SIZE,
  defaultAuditFilters,
  hasActiveAuditFilters,
  parseAuditFilters,
  serializeAuditFilters,
  toListParams,
  type AuditFilters,
} from "../model/audit-filters";
import { AuditToolbar } from "./AuditToolbar";

/** The log shows money, shares and sign-ins: only for `audit_logs.read`. */
export function AuditLogList() {
  const { user } = useSession();
  if (!user) return null;
  return hasPermission(user.permissions, "audit_logs.read") ? <List /> : <NoAccess />;
}

function List() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const queryString = useSearchParams().toString();
  const filters = useMemo(
    () => parseAuditFilters(new URLSearchParams(queryString)),
    [queryString],
  );

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<AuditFilters>) => {
      const query = serializeAuditFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  const resetFilters = useCallback(() => updateFilters(defaultAuditFilters), [updateFilters]);

  const query = useQuery(auditLogQueries.list(toListParams(filters)));
  const data = query.data;

  // A page past the end (an old link) → the last page.
  const lastPage = data ? Math.max(1, data.totalPages) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  if (query.error instanceof ApiError && query.error.status === 403) return <NoAccess />;

  const filtered = hasActiveAuditFilters(filters);
  return (
    <div className="flex flex-col gap-4">
      <AuditToolbar filters={filters} onChange={updateFilters} onReset={resetFilters} />
      {query.isError && !data ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("auditLog.list.loadError")}</AlertTitle>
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
        <AuditLogSkeleton />
      ) : data.items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileClock />
            </EmptyMedia>
            <EmptyTitle>
              {filtered ? t("auditLog.list.emptyFiltered") : t("auditLog.list.empty")}
            </EmptyTitle>
            {filtered ? (
              <EmptyDescription>{t("auditLog.list.emptyFilteredHint")}</EmptyDescription>
            ) : null}
          </EmptyHeader>
          {filtered ? (
            <Button variant="outline" onClick={resetFilters}>
              {t("common.tozalash")}
            </Button>
          ) : null}
        </Empty>
      ) : (
        <div
          className={cn(
            "rounded-xl border bg-card transition-opacity",
            query.isPlaceholderData && "opacity-60",
          )}
          aria-busy={query.isPlaceholderData}
        >
          <AuditEntryList
            entries={data.items}
            context={{ kind: "log" }}
            onShowObjectHistory={(entity, entityId) => {
              updateFilters({ entity, entityId });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      )}
      {data ? (
        <ListPagination
          page={filters.page}
          pageSize={AUDIT_PAGE_SIZE}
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

export function AuditLogSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border p-4" aria-busy>
      {Array.from({ length: 8 }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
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
        <EmptyDescription>{t("auditLog.noAccess.description")}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
