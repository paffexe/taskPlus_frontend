import Link from "next/link";
import { Archive, ClipboardList, SearchX } from "lucide-react";
import { ManagerName } from "@/entities/manager";
import {
  OrderDeadline,
  OrderStatusBadge,
  OrderTeamAvatars,
  isOrderLocked,
  workTypeLabels,
  type OrderListItem,
  type OrderSortField,
} from "@/entities/order";
import { clientRoute, orderRoute, projectRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDateOnly } from "@/shared/lib/format-date";
import { formatMoney } from "@/shared/lib/money";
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
import { hasActiveOrderFilters, type OrderFilters } from "../model/order-filters";
import { OrderRowActions } from "./OrderRowActions";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const ACTIONS_COLUMN = (t: Translator) => t("orders.ordersTable.amallar");

type OrdersTableProps = {
  orders: OrderListItem[];
  permissions: readonly string[];
  /** `orders.read_amounts`: the amount column. */
  canReadAmounts: boolean;
  filters: OrderFilters;
  sorting: TableSorting<OrderSortField>;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
  /** Empty list without filters: the first order is added from here. */
  createAction?: React.ReactNode;
};

export function OrdersTable({
  orders,
  permissions,
  canReadAmounts,
  filters,
  sorting,
  isUpdating,
  onResetFilters,
  createAction,
}: OrdersTableProps) {
  const t = useTranslations();
  if (orders.length === 0) {
    return <OrdersEmpty filters={filters} onResetFilters={onResetFilters} createAction={createAction} />;
  }

  return (
    <div
      className={cn("rounded-lg border transition-opacity", isUpdating && "opacity-60")}
      aria-busy={isUpdating}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <SortableTableHead field="id" sorting={sorting} className="w-0">
              {t("common.id")}
            </SortableTableHead>
            <TableHead>{t("common.buyurtma")}</TableHead>
            <TableHead>{t("common.holat")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("common.jamoa")}</TableHead>
            <TableHead className="hidden lg:table-cell">{t("common.menejer")}</TableHead>
            {canReadAmounts ? (
              <TableHead className="hidden text-right sm:table-cell">{t("common.summa")}</TableHead>
            ) : null}
            <SortableTableHead
              field="agreedAt"
              sorting={sorting}
              className="hidden xl:table-cell"
            >
              {t("common.kelishilgan")}
            </SortableTableHead>
            <SortableTableHead field="deadline" sorting={sorting}>
              {t("common.muddat")}
            </SortableTableHead>
            <TableHead>
              <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            // The name link stretches over the whole row, so any click on it opens the order.
            <TableRow
              key={order.id}
              className={cn("relative cursor-pointer", isOrderLocked(order.status) && "text-muted-foreground")}
            >
              <TableCell className="text-muted-foreground tabular-nums">{order.id}</TableCell>
              <TableCell className="whitespace-normal">
                <OrderName order={order} />
              </TableCell>
              <TableCell>
                <OrderStatusBadge status={order.status} />
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <OrderTeamAvatars team={order.team} />
              </TableCell>
              <TableCell className="hidden whitespace-normal lg:table-cell">
                <ManagerName manager={order.manager} />
              </TableCell>
              {canReadAmounts ? (
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {order.agreedAmount && order.currency
                    ? formatMoney(order.agreedAmount, order.currency)
                    : null}
                </TableCell>
              ) : null}
              <TableCell className="hidden text-muted-foreground tabular-nums xl:table-cell">
                {formatDateOnly(order.agreedAt)}
              </TableCell>
              <TableCell>
                <OrderDeadline order={order} />
              </TableCell>
              <TableCell className="w-0">
                <OrderRowActions order={order} permissions={permissions} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function OrderName({ order }: { order: OrderListItem }) {
  const t = useTranslations();
  const archived = !!order.archivedAt || !!order.project.archivedAt || !!order.client.archivedAt;
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={orderRoute(order.id)}
          className="font-medium text-foreground outline-none after:absolute after:inset-0 focus-visible:underline"
        >
          {order.moduleName}
        </Link>
        {archived ? (
          <Badge variant="secondary">
            <Archive data-icon="inline-start" />
            {order.archivedAt
              ? t("common.arxivda")
              : order.client.archivedAt
                ? t("common.mijozArxivda")
                : t("common.loyihaArxivda")}
          </Badge>
        ) : null}
      </div>
      <span className="text-xs text-muted-foreground">
        <Link
          href={projectRoute(order.project.id)}
          className="relative z-10 underline-offset-4 hover:text-foreground hover:underline"
        >
          {order.project.name}
        </Link>
        {", "}
        <Link
          href={clientRoute(order.client.id)}
          className="relative z-10 underline-offset-4 hover:text-foreground hover:underline"
        >
          {order.client.name}
        </Link>
        <span className="hidden sm:inline"> · {workTypeLabels(t)[order.workType]}</span>
      </span>
    </div>
  );
}

function OrdersEmpty({
  filters,
  onResetFilters,
  createAction,
}: Pick<OrdersTableProps, "filters" | "onResetFilters" | "createAction">) {
  const t = useTranslations();
  const filtered = hasActiveOrderFilters(filters);
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">{filtered ? <SearchX /> : <ClipboardList />}</EmptyMedia>
        <EmptyTitle>{filtered ? t("common.hechNarsaTopilmadi") : t("orders.ordersEmpty.ochiqBuyurtmalarYoq")}</EmptyTitle>
        <EmptyDescription>
          {filtered
            ? t("orders.ordersEmpty.boshqaNomBilanQidirib")
            : t("orders.ordersEmpty.buyurtmaMijozgaSotilganIsh")}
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
export function OrdersTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {withToolbar ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-full sm:w-64" />
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-8 w-42" />
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-8 w-28" />
        </div>
      ) : null}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-0">{t("common.id")}</TableHead>
              <TableHead>{t("common.buyurtma")}</TableHead>
              <TableHead>{t("common.holat")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("common.jamoa")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("common.menejer")}</TableHead>
              <TableHead>{t("common.muddat")}</TableHead>
              <TableHead>
                <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }, (_, row) => (
              <TableRow key={row}>
                <TableCell>
                  <Skeleton className="h-3.5 w-6" />
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1.5">
                    <Skeleton className="h-3.5 w-40" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Skeleton className="h-7 w-16 rounded-full" />
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <Skeleton className="h-3.5 w-28" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-3.5 w-20" />
                </TableCell>
                <TableCell />
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
