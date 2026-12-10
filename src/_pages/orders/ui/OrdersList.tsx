"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRightLeftIcon, CircleAlert, PlusIcon, ShieldX } from "lucide-react";
import { managerQueries } from "@/entities/manager";
import { OPEN_ORDER_STATUSES, orderQueries, type OrderSortField } from "@/entities/order";
import { projectQueries } from "@/entities/project";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_ORDER_SORT,
  ORDERS_PAGE_SIZE,
  defaultOrderFilters,
  parseOrderFilters,
  serializeOrderFilters,
  toListParams,
  type OrderFilters,
} from "../model/order-filters";
import { OrderFormDialog } from "./OrderFormDialog";
import { OrderManagerDialog } from "./OrderManagerDialog";
import { OrdersBoard } from "./OrdersBoard";
import { OrdersTable, OrdersTableSkeleton } from "./OrdersTable";
import { OrdersToolbar } from "./OrdersToolbar";
import { useTranslations } from "next-intl";

/** Query parameter that opens the "new order" form (a project's "Yangi buyurtma"). */
const CREATE_PARAM = "new";

/** Every order the user may see, as a table or a kanban board (handoff §10). */
export function OrdersList() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useSession();
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);
  const canReadAmounts = hasPermission(permissions, "orders.read_amounts");
  // The amount is required, so creating also needs to see amounts.
  const canCreate = hasPermission(permissions, "orders.create") && canReadAmounts;
  const canUpdate = hasPermission(permissions, "orders.update");

  const queryString = searchParams.toString();
  const filters = useMemo(() => parseOrderFilters(new URLSearchParams(queryString)), [queryString]);
  const createRequested = searchParams.get(CREATE_PARAM) === "1";
  const kanban = filters.view === "kanban";

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<OrderFilters>) => {
      const query = serializeOrderFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultOrderFilters, sort: filters.sort, view: filters.view }),
    [updateFilters, filters.sort, filters.view],
  );
  const sorting = useMemo<TableSorting<OrderSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_ORDER_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  // The board loads its own columns.
  const query = useQuery({ ...orderQueries.list(toListParams(filters)), enabled: !kanban });
  const data = query.data;

  // The manager in `?manager=`: from the rows, or from the managers one can pick.
  const managerFromRows = data?.items.find((item) => item.manager.id === filters.managerId)?.manager;
  const managerOptions = useQuery({
    ...managerQueries.options(),
    enabled: !!filters.managerId && !managerFromRows,
  });
  const managerOption = managerOptions.data?.find((manager) => manager.id === filters.managerId);
  const manager = managerFromRows ?? (managerOption ? { ...managerOption, active: true } : null);

  // How many open orders the filtered manager has, for "move them all".
  const managerOrders = useQuery({
    ...orderQueries.list({
      managerId: filters.managerId,
      statuses: OPEN_ORDER_STATUSES,
      archived: "false",
      sort: "id",
      order: "asc",
      page: 1,
      pageSize: 1,
    }),
    enabled: canUpdate && !!filters.managerId,
  });
  const managerOrderCount = managerOrders.data?.total ?? 0;

  // The project in `?project=`, for a new order started from its page.
  const project = useQuery({
    ...projectQueries.detail(filters.projectId ?? 0),
    enabled: canCreate && createRequested && !!filters.projectId,
    retry: false,
  });

  // A page past the end (old link, or the last row on it was archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / ORDERS_PAGE_SIZE)) : null;
  useEffect(() => {
    if (!kanban && lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [kanban, lastPage, filters.page, query.isPlaceholderData, updateFilters]);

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
    project.data && !project.data.archivedAt && !project.data.client.archivedAt
      ? { id: project.data.id, name: project.data.name, client: project.data.client }
      : null;

  const addButton = canCreate ? (
    <Button onClick={() => setCreating(true)}>
      <PlusIcon data-icon="inline-start" />
      {t("common.yangiBuyurtma")}
    </Button>
  ) : null;

  const actions = (
    <>
      {canUpdate && manager && managerOrderCount > 0 ? (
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
        <OrderFormDialog
          mode="create"
          project={presetProject}
          canReadAmounts={canReadAmounts}
          open={createOpen}
          onOpenChange={(open) => (open ? setCreating(true) : closeCreate())}
        />
      ) : null}
      {canUpdate && manager ? (
        <OrderManagerDialog
          kind="all"
          from={manager}
          count={managerOrderCount}
          onMoved={(to) => updateFilters({ managerId: to.id })}
          open={reassigning}
          onOpenChange={setReassigning}
        />
      ) : null}
    </>
  );

  const toolbar = (
    <OrdersToolbar
      filters={filters}
      manager={manager}
      onChange={updateFilters}
      onReset={resetFilters}
      actions={actions}
    />
  );

  if (kanban) {
    return (
      <div className="flex flex-col gap-4">
        {toolbar}
        <OrdersBoard
          filters={filters}
          canMove={canUpdate}
          canMoveBack={canUpdate && hasPermission(permissions, "orders.revert_status")}
          onShowStatus={(status) => updateFilters({ view: "table", statuses: [status] })}
        />
        {dialogs}
      </div>
    );
  }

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
            <EmptyDescription>{t("orders.ordersList.buyurtmalarniKorishUchunRuxsatingiz")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }
    return (
      <div className="flex flex-col gap-4">
        {toolbar}
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("orders.ordersList.buyurtmalarniYuklabBolmadi")}</AlertTitle>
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
          <OrdersTable
            orders={data.items}
            permissions={permissions}
            canReadAmounts={canReadAmounts}
            filters={filters}
            sorting={sorting}
            isUpdating={query.isPlaceholderData}
            onResetFilters={resetFilters}
            createAction={addButton}
          />
          <ListPagination
            page={filters.page}
            pageSize={ORDERS_PAGE_SIZE}
            total={data.total}
            isUpdating={query.isPlaceholderData}
            onPageChange={(page) => {
              updateFilters({ page });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      ) : (
        <OrdersTableSkeleton withToolbar={false} />
      )}
      {dialogs}
    </div>
  );
}
