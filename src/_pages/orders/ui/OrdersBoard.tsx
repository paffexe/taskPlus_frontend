"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { CalendarIcon, CircleAlert, EllipsisIcon } from "lucide-react";
import {
  ORDER_STATUSES,
  OrderStatusBadge,
  OrderTeamAvatars,
  canMoveOrder,
  deadlineState,
  isBackMove,
  orderBackMoves,
  orderQueries,
  orderStatusLabels,
  orderStatusMoves,
  type OrderListItem,
  type OrderStatus,
} from "@/entities/order";
import { orderRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDateOnly } from "@/shared/lib/format-date";
import { formatMoney } from "@/shared/lib/money";
import { Alert, AlertAction, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { toListParams, type OrderFilters } from "../model/order-filters";
import { moveLabel, useOrderStatusMove } from "./OrderStatusDialog";
import { useTranslations } from "next-intl";

/** Cards loaded per column; the rest are reached from the table, filtered to that status. */
const COLUMN_SIZE = 50;

type OrdersBoardProps = {
  filters: OrderFilters;
  /** `orders.update`: cards can be dragged to another status. */
  canMove: boolean;
  /** `orders.revert_status`: also to an earlier one, with a reason. */
  canMoveBack: boolean;
  /** Opens the table filtered to one status ("N ta yana"). */
  onShowStatus: (status: OrderStatus) => void;
};

/** One column per status the filter allows (open ones by default), each loaded on its own. */
export function OrdersBoard({ filters, canMove, canMoveBack, onShowStatus }: OrdersBoardProps) {
  const t = useTranslations();
  const statuses = (filters.statuses.length > 0 ? filters.statuses : ORDER_STATUSES).filter(
    (status) => ORDER_STATUSES.includes(status),
  );
  // Columns in the status flow's order, whatever order the filter has.
  const columns = ORDER_STATUSES.filter((status) => statuses.includes(status));
  const base = toListParams(filters);
  const results = useQueries({
    queries: columns.map((status) =>
      orderQueries.list({
        ...base,
        statuses: [status],
        // Most urgent first; no deadline last.
        sort: "deadline",
        order: "asc",
        page: 1,
        pageSize: COLUMN_SIZE,
      }),
    ),
  });

  const statusMove = useOrderStatusMove({ canMoveBack });
  const [dragging, setDragging] = useState<OrderListItem | null>(null);
  const [over, setOver] = useState<OrderStatus | null>(null);

  const draggable = (order: OrderListItem) =>
    canMove &&
    !order.archivedAt &&
    !order.project.archivedAt &&
    !order.client.archivedAt &&
    (orderStatusMoves[order.status].length > 0 ||
      (canMoveBack && orderBackMoves[order.status].length > 0));

  return (
    <div className="flex flex-col gap-2">
      <div className="-mx-1 grid auto-cols-[minmax(15rem,1fr)] grid-flow-col items-start gap-3 overflow-x-auto px-1 pb-2">
        {columns.map((status, index) => {
          const result = results[index];
          const items = result.data?.items ?? [];
          const allowed = dragging
            ? canMoveOrder(dragging.status, status) ||
              (canMoveBack && isBackMove(dragging.status, status))
            : false;
          return (
            <section
              key={status}
              aria-label={t("orders.ordersBoard.columnLabel", {
                status: orderStatusLabels(t)[status],
                count: result.data?.total ?? 0,
              })}
              className={cn(
                "flex min-h-40 flex-col gap-2 rounded-xl bg-muted/60 p-2 outline-2 -outline-offset-2 outline-transparent transition-[opacity,outline-color]",
                dragging && dragging.status !== status && !allowed && "opacity-45",
                allowed && "outline-dashed outline-ring",
                allowed && over === status && "bg-muted",
              )}
              onDragOver={(event) => {
                if (!allowed) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setOver(status);
              }}
              onDragLeave={() => setOver((current) => (current === status ? null : current))}
              onDrop={(event) => {
                event.preventDefault();
                setOver(null);
                if (dragging && allowed) statusMove.request(dragging, status);
                setDragging(null);
              }}
            >
              <header className="flex items-center justify-between px-1 pt-0.5">
                <OrderStatusBadge status={status} />
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
                  {result.isFetching && result.data ? <Spinner className="size-3" /> : null}
                  {result.data?.total ?? ""}
                </span>
              </header>

              {result.isPending ? (
                <>
                  <Skeleton className="h-24 rounded-lg" />
                  <Skeleton className="h-24 rounded-lg" />
                </>
              ) : result.isError ? (
                <Alert variant="destructive" className="text-xs">
                  <CircleAlert />
                  <AlertDescription>{t("orders.ordersBoard.yuklabBolmadi")}</AlertDescription>
                  <AlertAction>
                    <Button size="xs" variant="outline" onClick={() => result.refetch()}>
                      {t("orders.ordersBoard.qayta")}
                    </Button>
                  </AlertAction>
                </Alert>
              ) : items.length === 0 ? (
                <p className="px-1 py-6 text-center text-sm text-muted-foreground">{t("orders.ordersBoard.bosh")}</p>
              ) : (
                items.map((order) => (
                  <BoardCard
                    key={order.id}
                    order={order}
                    draggable={draggable(order)}
                    canMoveBack={canMoveBack && orderBackMoves[order.status].length > 0}
                    busy={statusMove.busyId === order.id}
                    isDragging={dragging?.id === order.id}
                    onDragStart={() => setDragging(order)}
                    onDragEnd={() => {
                      setDragging(null);
                      setOver(null);
                    }}
                    onMove={(to) => statusMove.request(order, to)}
                    onMoveBack={() => statusMove.requestBack(order)}
                  />
                ))
              )}

              {result.data && result.data.total > items.length ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={() => onShowStatus(status)}
                >
                  {t("orders.ordersBoard.yanaTaJadvaldaKorish", { value: result.data.total - items.length })}
                </Button>
              ) : null}
            </section>
          );
        })}
      </div>
      {canMove ? (
        <p className="text-sm text-muted-foreground">
          {t("orders.ordersBoard.kartaniBoshqaUstungaSudrab")}{canMoveBack ? t("orders.ordersBoard.oldingiHolatgaQaytarishEsa") : "."}
          {columns.includes("CLOSED") || columns.includes("CANCELLED")
            ? null
            : ` ${t("orders.ordersBoard.addClosedHint")}`}
        </p>
      ) : null}
      {statusMove.dialog}
    </div>
  );
}

function BoardCard({
  order,
  draggable,
  canMoveBack,
  busy,
  isDragging,
  onDragStart,
  onDragEnd,
  onMove,
  onMoveBack,
}: {
  order: OrderListItem;
  draggable: boolean;
  canMoveBack: boolean;
  busy: boolean;
  isDragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (to: OrderStatus) => void;
  onMoveBack: () => void;
}) {
  const t = useTranslations();
  const deadline = deadlineState(t, order);
  const moves = draggable ? orderStatusMoves[order.status] : [];
  return (
    <article
      draggable={draggable}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(order.id));
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "relative flex flex-col gap-2 rounded-lg border bg-background p-3 text-sm shadow-xs",
        draggable && "cursor-grab active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
    >
      <div className="flex items-start gap-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            href={orderRoute(order.id)}
            draggable={false}
            className="leading-snug font-medium underline-offset-4 hover:underline"
          >
            {order.moduleName}
          </Link>
          <span className="truncate text-xs text-muted-foreground">
            {order.project.name}, {order.client.name}
          </span>
        </div>
        {draggable ? (
          // The same moves without dragging (keyboard, touch).
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                className="-mt-0.5 -mr-1 text-muted-foreground"
                aria-label={t("orders.boardCard.holatniOzgartirish")}
                disabled={busy}
              >
                {busy ? <Spinner /> : <EllipsisIcon />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                {t("orders.boardCard.holatniOzgartirish")}
              </DropdownMenuLabel>
              {moves.map((to) => (
                <DropdownMenuItem
                  key={to}
                  variant={to === "CANCELLED" ? "destructive" : "default"}
                  onSelect={() => onMove(to)}
                >
                  {moveLabel(t, order.status, to)}
                </DropdownMenuItem>
              ))}
              {canMoveBack ? (
                <>
                  {moves.length > 0 ? <DropdownMenuSeparator /> : null}
                  <DropdownMenuItem onSelect={onMoveBack}>{t("common.oldingiHolatgaQaytarish")}</DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-2">
        <OrderTeamAvatars team={order.team} className="text-xs" />
        {order.deadline ? (
          <span
            className={cn(
              "flex items-center gap-1 text-xs tabular-nums",
              deadline.tone === "late"
                ? "font-medium text-destructive"
                : deadline.tone === "soon"
                  ? "text-warning"
                  : "text-muted-foreground",
            )}
            title={deadline.text ?? undefined}
          >
            <CalendarIcon className="size-3" />
            {formatDateOnly(order.deadline).slice(0, 5)}
            {deadline.tone === "late"
              ? ` · ${t("orders.ordersBoard.daysLateShort", { days: order.daysLate ?? 0 })}`
              : null}
          </span>
        ) : null}
      </div>
      {order.agreedAmount && order.currency ? (
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatMoney(order.agreedAmount, order.currency)}
        </span>
      ) : null}
    </article>
  );
}
