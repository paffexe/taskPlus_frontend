"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRightLeftIcon, CircleAlert, PlusIcon, ShieldX } from "lucide-react";
import { clientRefQuery } from "@/entities/client";
import { managerQueries } from "@/entities/manager";
import { projectQueries, type ProjectSortField } from "@/entities/project";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_PROJECT_SORT,
  PROJECTS_PAGE_SIZE,
  defaultProjectFilters,
  parseProjectFilters,
  serializeProjectFilters,
  toListParams,
  type ProjectFilters,
} from "../model/project-filters";
import { ProjectFormDialog } from "./ProjectFormDialog";
import { ProjectManagerDialog } from "./ProjectManagerDialog";
import { ProjectsTable, ProjectsTableSkeleton } from "./ProjectsTable";
import { ProjectsToolbar } from "./ProjectsToolbar";
import { useTranslations } from "next-intl";

/** Query parameter that opens the "new project" form (a client card's "Loyiha qoʻshish"). */
const CREATE_PARAM = "new";

/** Projects of every client, with search, filters and pages (handoff §8). */
export function ProjectsList() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useSession();
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);
  const canCreate = hasPermission(permissions, "projects.create");
  const canUpdate = hasPermission(permissions, "projects.update");

  const queryString = searchParams.toString();
  const filters = useMemo(
    () => parseProjectFilters(new URLSearchParams(queryString)),
    [queryString],
  );
  const createRequested = searchParams.get(CREATE_PARAM) === "1";

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<ProjectFilters>) => {
      const query = serializeProjectFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultProjectFilters, sort: filters.sort }),
    [updateFilters, filters.sort],
  );
  const sorting = useMemo<TableSorting<ProjectSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_PROJECT_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  const query = useQuery(projectQueries.list(toListParams(filters)));
  const data = query.data;

  // The client in `?client=`: its name (and manager, for a new project) from its card.
  const clientFromRows = data?.items.find((item) => item.client.id === filters.clientId)?.client;
  const clientCard = useQuery({
    ...clientRefQuery(filters.clientId ?? 0),
    enabled: !!filters.clientId && (createRequested || !clientFromRows),
    retry: false,
  });
  const clientName = clientFromRows?.name ?? clientCard.data?.name ?? null;

  // The manager in `?manager=`: from the rows, or from the managers one can pick.
  const managerFromRows = data?.items.find((item) => item.manager.id === filters.managerId)?.manager;
  const managerOptions = useQuery({
    ...managerQueries.options(),
    enabled: !!filters.managerId && !managerFromRows,
  });
  const managerOption = managerOptions.data?.find((manager) => manager.id === filters.managerId);
  const manager = managerFromRows ?? (managerOption ? { ...managerOption, active: true } : null);

  // How many active projects the filtered manager has, for "move them all".
  const managerProjects = useQuery({
    ...projectQueries.list({
      managerId: filters.managerId,
      archived: "false",
      sort: "id",
      order: "asc",
      page: 1,
      pageSize: 1,
    }),
    enabled: canUpdate && !!filters.managerId,
  });
  const managerProjectCount = managerProjects.data?.total ?? 0;

  // A page past the end (old link, or the last row on it was archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / PROJECTS_PAGE_SIZE)) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  const [creating, setCreating] = useState(false);
  const [reassigning, setReassigning] = useState(false);
  // `?new=1` opens the form once the client it is for is known.
  const clientReady = !filters.clientId || !!clientCard.data || clientCard.isError;
  const createOpen = canCreate && (creating || (createRequested && clientReady));
  const closeCreate = () => {
    setCreating(false);
    if (createRequested) {
      const params = new URLSearchParams(queryString);
      params.delete(CREATE_PARAM);
      const rest = params.toString();
      router.replace(rest ? `${pathname}?${rest}` : pathname, { scroll: false });
    }
  };
  const presetClient =
    filters.clientId && clientCard.data && !clientCard.data.archivedAt
      ? {
          id: clientCard.data.id,
          name: clientCard.data.name,
          manager: clientCard.data.manager,
        }
      : filters.clientId && clientName
        ? { id: filters.clientId, name: clientName }
        : null;

  const addButton = canCreate ? (
    <Button onClick={() => setCreating(true)}>
      <PlusIcon data-icon="inline-start" />
      {t("common.yangiLoyiha")}
    </Button>
  ) : null;

  const actions = (
    <>
      {canUpdate && manager && managerProjectCount > 0 ? (
        <Button variant="outline" onClick={() => setReassigning(true)}>
          <ArrowRightLeftIcon data-icon="inline-start" />
          {t("common.boshqaMenejergaOtkazish")}
        </Button>
      ) : null}
      {addButton}
    </>
  );

  const dialogs = (
    <>
      {canCreate ? (
        <ProjectFormDialog
          mode="create"
          client={presetClient}
          open={createOpen}
          onOpenChange={(open) => (open ? setCreating(true) : closeCreate())}
        />
      ) : null}
      {canUpdate && manager ? (
        <ProjectManagerDialog
          kind="all"
          from={manager}
          count={managerProjectCount}
          onMoved={(to) => updateFilters({ managerId: to.id })}
          open={reassigning}
          onOpenChange={setReassigning}
        />
      ) : null}
    </>
  );

  const toolbar = (
    <ProjectsToolbar
      filters={filters}
      clientName={clientName}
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
            <EmptyDescription>{t("projects.projectsList.loyihalarRoyxatiniKorishUchun")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }
    return (
      <div className="flex flex-col gap-4">
        {toolbar}
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("projects.projectsList.loyihalarniYuklabBolmadi")}</AlertTitle>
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
          <ProjectsTable
            projects={data.items}
            permissions={permissions}
            filters={filters}
            sorting={sorting}
            isUpdating={query.isPlaceholderData}
            onResetFilters={resetFilters}
            createAction={addButton}
          />
          <ListPagination
            page={filters.page}
            pageSize={PROJECTS_PAGE_SIZE}
            total={data.total}
            isUpdating={query.isPlaceholderData}
            onPageChange={(page) => {
              updateFilters({ page });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      ) : (
        <ProjectsTableSkeleton withToolbar={false} />
      )}
      {dialogs}
    </div>
  );
}
