"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRightLeftIcon, CircleAlert, PlusIcon, ShieldX } from "lucide-react";
import {
  OPEN_REQUEST_STATUSES,
  requestQueries,
  type RequestSortField,
} from "@/entities/change-request";
import { managerQueries } from "@/entities/manager";
import { projectQueries } from "@/entities/project";
import { ApiError, useSession, ERROR_KEYS } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_REQUEST_SORT,
  REQUESTS_PAGE_SIZE,
  defaultRequestFilters,
  parseRequestFilters,
  serializeRequestFilters,
  toListParams,
  type RequestFilters,
} from "../model/request-filters";
import { RequestFormDialog } from "./RequestFormDialog";
import { RequestManagerDialog } from "./RequestManagerDialog";
import { RequestsTable, RequestsTableSkeleton } from "./RequestsTable";
import { RequestsToolbar } from "./RequestsToolbar";
import { useTranslations } from "next-intl";

/** Query parameter that opens the "new request" form (a project's "Yangi soʻrov"). */
const CREATE_PARAM = "new";

/** Every change request the user may see. */
export function RequestsList() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useSession();
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);
  const canCreate = hasPermission(permissions, "change_requests.create");
  const canUpdate = hasPermission(permissions, "change_requests.update");

  const queryString = searchParams.toString();
  const filters = useMemo(
    () => parseRequestFilters(new URLSearchParams(queryString)),
    [queryString],
  );
  const createRequested = searchParams.get(CREATE_PARAM) === "1";

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<RequestFilters>) => {
      const query = serializeRequestFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultRequestFilters, sort: filters.sort }),
    [updateFilters, filters.sort],
  );
  const sorting = useMemo<TableSorting<RequestSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_REQUEST_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  const query = useQuery(requestQueries.list(toListParams(filters)));
  const data = query.data;

  // The manager in `?manager=`: from the rows, or from the managers one can pick.
  const managerFromRows = data?.items.find((item) => item.manager.id === filters.managerId)?.manager;
  const managerOptions = useQuery({
    ...managerQueries.options(),
    enabled: !!filters.managerId && !managerFromRows,
  });
  const managerOption = managerOptions.data?.find((option) => option.id === filters.managerId);
  const manager = managerFromRows ?? (managerOption ? { ...managerOption, active: true } : null);

  // How many open requests the filtered manager has, for "move them all".
  const managerRequests = useQuery({
    ...requestQueries.list({
      managerId: filters.managerId,
      statuses: OPEN_REQUEST_STATUSES,
      archived: "false",
      sort: "id",
      order: "asc",
      page: 1,
      pageSize: 1,
    }),
    enabled: canUpdate && !!filters.managerId,
  });
  const managerRequestCount = managerRequests.data?.total ?? 0;

  // The project in `?project=`, for a new request started from its page.
  const project = useQuery({
    ...projectQueries.detail(filters.projectId ?? 0),
    enabled: canCreate && createRequested && !!filters.projectId,
    retry: false,
  });

  // A page past the end (old link, or the last row on it was archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / REQUESTS_PAGE_SIZE)) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  const [creating, setCreating] = useState(false);
  const [reassigning, setReassigning] = useState(false);
  // `?new=1` opens the form once the project it is for is known.
  const projectReady = !filters.projectId || !!project.data || project.isError;
  const createOpen = canCreate && (creating || (createRequested && projectReady));
  const closeCreate = () => {
    setCreating(false);
    if (createRequested) {
      const params = new URLSearchParams(queryString);
      params.delete(CREATE_PARAM);
      const rest = params.toString();
      router.replace(rest ? `${pathname}?${rest}` : pathname, { scroll: false });
    }
  };
  const presetProject =
    createRequested && project.data && !project.data.archivedAt && !project.data.client.archivedAt
      ? { id: project.data.id, name: project.data.name, client: project.data.client }
      : null;

  if (query.isError && !data && query.error instanceof ApiError && query.error.status === 403) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
          <EmptyDescription>{t("changeRequests.requestsList.ozgartirishSorovlariniKorishUchun")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const addButton = canCreate ? (
    <Button onClick={() => setCreating(true)}>
      <PlusIcon data-icon="inline-start" />
      {t("common.yangiSorov")}
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      <RequestsToolbar
        filters={filters}
        manager={manager}
        permissions={permissions}
        onChange={updateFilters}
        onReset={resetFilters}
        actions={
          <>
            {canUpdate && manager && managerRequestCount > 0 ? (
              <Button variant="outline" onClick={() => setReassigning(true)}>
                <ArrowRightLeftIcon data-icon="inline-start" />
                {t("common.boshqaMenejergaOtkazish")}
              </Button>
            ) : null}
            {addButton}
          </>
        }
      />
      {data ? (
        <>
          <RequestsTable
            requests={data.items}
            permissions={permissions}
            userId={user?.id}
            filters={filters}
            sorting={sorting}
            isUpdating={query.isPlaceholderData}
            onResetFilters={resetFilters}
            createAction={addButton}
          />
          <ListPagination
            page={filters.page}
            pageSize={REQUESTS_PAGE_SIZE}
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
          <AlertTitle>{t("changeRequests.requestsList.sorovlarniYuklabBolmadi")}</AlertTitle>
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
        <RequestsTableSkeleton withToolbar={false} />
      )}

      {canCreate ? (
        <RequestFormDialog
          mode="create"
          project={presetProject}
          canAssign={hasPermission(permissions, "change_requests.assign")}
          open={createOpen}
          onOpenChange={(open) => (open ? setCreating(true) : closeCreate())}
        />
      ) : null}
      {canUpdate && manager ? (
        <RequestManagerDialog
          kind="all"
          from={manager}
          count={managerRequestCount}
          onMoved={(to) => updateFilters({ managerId: to.id })}
          open={reassigning}
          onOpenChange={setReassigning}
        />
      ) : null}
    </div>
  );
}
