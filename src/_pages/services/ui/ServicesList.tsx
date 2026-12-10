"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, PlusIcon, ShieldX, TagsIcon } from "lucide-react";
import { serviceQueries, type ServiceSortField } from "@/entities/service";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { settingsRoutes } from "@/shared/config";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_SERVICE_SORT,
  SERVICES_PAGE_SIZE,
  defaultServiceFilters,
  parseServiceFilters,
  serializeServiceFilters,
  toListParams,
  type ServiceFilters,
} from "../model/service-filters";
import { ServiceFormDialog, type ServiceDialogTarget } from "./ServiceFormDialog";
import { ServicesTable, ServicesTableSkeleton } from "./ServicesTable";
import { ServicesToolbar } from "./ServicesToolbar";
import { useTranslations } from "next-intl";

/** The service catalogue, with search, a category filter and pages (handoff §9). */
export function ServicesList() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useSession();
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);
  const canCreate = hasPermission(permissions, "services.create");
  const canUpdate = hasPermission(permissions, "services.update");
  const canManageCategories = hasPermission(permissions, "services.manage_categories");

  const queryString = searchParams.toString();
  const filters = useMemo(
    () => parseServiceFilters(new URLSearchParams(queryString)),
    [queryString],
  );

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<ServiceFilters>) => {
      const query = serializeServiceFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultServiceFilters, sort: filters.sort }),
    [updateFilters, filters.sort],
  );
  const sorting = useMemo<TableSorting<ServiceSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_SERVICE_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  const query = useQuery(serviceQueries.list(toListParams(filters)));
  const data = query.data;
  const categories = useQuery(serviceQueries.categories());
  const noCategories = categories.data?.length === 0;

  // A page past the end (old link, or the last row on it was archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / SERVICES_PAGE_SIZE)) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  const [dialog, setDialog] = useState<ServiceDialogTarget | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const openDialog = (target: ServiceDialogTarget) => {
    setDialog(target);
    setDialogOpen(true);
  };

  const addButton = canCreate ? (
    <Button onClick={() => openDialog({ mode: "create", categoryId: filters.categoryId })}>
      <PlusIcon data-icon="inline-start" />
      {t("services.servicesList.yangiXizmat")}
    </Button>
  ) : null;
  // No categories yet: a service needs one, so that comes first.
  const emptyAction =
    noCategories && canManageCategories ? (
      <Button asChild>
        <Link href={settingsRoutes.serviceCategories}>
          <TagsIcon data-icon="inline-start" />
          {t("services.servicesList.kategoriyaQoshish")}
        </Link>
      </Button>
    ) : noCategories ? null : (
      addButton
    );

  const toolbar = (
    <ServicesToolbar
      filters={filters}
      onChange={updateFilters}
      onReset={resetFilters}
      actions={addButton}
    />
  );

  const dialogs = dialog ? (
    <ServiceFormDialog
      target={dialog}
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      canUpdate={canUpdate}
      canManageCategories={canManageCategories}
    />
  ) : null;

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
            <EmptyDescription>{t("services.servicesList.xizmatlarKataloginiKorishUchun")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }
    return (
      <div className="flex flex-col gap-4">
        {toolbar}
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("services.servicesList.xizmatlarniYuklabBolmadi")}</AlertTitle>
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
        {dialogs}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {toolbar}
      {data ? (
        <>
          <ServicesTable
            services={data.items}
            permissions={permissions}
            filters={filters}
            sorting={sorting}
            isUpdating={query.isPlaceholderData}
            onResetFilters={resetFilters}
            onOpen={(service) => openDialog({ mode: "open", service })}
            onFilterCategory={(categoryId) => updateFilters({ categoryId })}
            emptyAction={emptyAction}
            noCategories={noCategories}
          />
          <ListPagination
            page={filters.page}
            pageSize={SERVICES_PAGE_SIZE}
            total={data.total}
            isUpdating={query.isPlaceholderData}
            onPageChange={(page) => {
              updateFilters({ page });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      ) : (
        <ServicesTableSkeleton withToolbar={false} />
      )}
      {dialogs}
    </div>
  );
}
