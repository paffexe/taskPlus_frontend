"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Archive, CalendarClockIcon, SearchX } from "lucide-react";
import { ManagerName } from "@/entities/manager";
import {
  PlannedDue,
  ScheduleStatusBadge,
  plannedTitle,
  type PlannedListItem,
  type ScheduleSortField,
  type ScheduleTotal,
} from "@/entities/scheduled-payment";
import { PlannedActions } from "@/features/manage-scheduled-payment";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { clientRoute, orderRoute, scheduledPaymentRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatMoney, groupDigits } from "@/shared/lib/money";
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
import { hasActiveScheduleFilters, type ScheduleFilters } from "../model/schedule-filters";
import { useTranslations } from "next-intl";

type ScheduleTableProps = {
  items: PlannedListItem[];
  permissions: readonly string[];
  filters: ScheduleFilters;
  sorting: TableSorting<ScheduleSortField>;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
};

export function ScheduleTable({
  items,
  permissions,
  filters,
  sorting,
  isUpdating,
  onResetFilters,
}: ScheduleTableProps) {
  const t = useTranslations();
  if (items.length === 0) {
    return <ScheduleEmpty filters={filters} onResetFilters={onResetFilters} />;
  }
  return (
    <div
      className={cn("rounded-lg border transition-opacity", isUpdating && "opacity-60")}
      aria-busy={isUpdating}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <SortableTableHead field="id" sorting={sorting} className="hidden w-0 sm:table-cell">
              {t("common.id")}
            </SortableTableHead>
            <TableHead>{t("scheduledPayments.scheduleTable.tolov")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("common.holat")}</TableHead>
            <SortableTableHead field="dueOn" sorting={sorting}>
              {t("common.muddat")}
            </SortableTableHead>
            <SortableTableHead field="amount" sorting={sorting} className="text-right">
              {t("common.summa")}
            </SortableTableHead>
            <TableHead className="hidden lg:table-cell">{t("common.menejer")}</TableHead>
            <TableHead>
              <span className="sr-only">{t("common.amallar")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            // The title link stretches over the whole row, so any click on it opens the page.
            <TableRow
              key={item.id}
              className={cn(
                "relative cursor-pointer",
                (item.status === "CANCELLED" || item.status === "PAID") && "text-muted-foreground",
              )}
            >
              <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                {item.id}
              </TableCell>
              <TableCell className="min-w-40 whitespace-normal">
                <PlannedName item={item} permissions={permissions} />
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <ScheduleStatusBadge status={item.status} />
              </TableCell>
              <TableCell>
                <PlannedDue item={item} />
              </TableCell>
              <TableCell className="text-right">
                <Amount item={item} />
              </TableCell>
              <TableCell className="hidden whitespace-normal lg:table-cell">
                <ManagerName manager={item.manager} />
              </TableCell>
              <TableCell className="w-0">
                <PlannedActions item={item} permissions={permissions} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function PlannedName({
  item,
  permissions,
}: {
  item: PlannedListItem;
  permissions: readonly string[];
}) {
  const t = useTranslations();
  const archived =
    !!item.archivedAt || !!item.order.archivedAt || !!item.project.archivedAt || !!item.client.archivedAt;
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={scheduledPaymentRoute(item.id)}
          className="font-medium break-words text-foreground outline-none after:absolute after:inset-0 focus-visible:underline"
        >
          {plannedTitle(t, item)}
        </Link>
        {archived ? (
          <Badge variant="secondary">
            <Archive data-icon="inline-start" />
            {item.archivedAt
              ? t("common.arxivda")
              : item.client.archivedAt
                ? t("common.mijozArxivda")
                : item.project.archivedAt
                  ? t("common.loyihaArxivda")
                  : t("common.buyurtmaArxivda")}
          </Badge>
        ) : null}
      </div>
      <span className="text-xs text-muted-foreground">
        <ParentLink
          href={hasScopedPermission(permissions, "orders.read") ? orderRoute(item.order.id) : null}
        >
          {item.order.moduleName}
        </ParentLink>
        {", "}
        <ParentLink
          href={hasPermission(permissions, "clients.read") ? clientRoute(item.client.id) : null}
        >
          {item.client.name}
        </ParentLink>
      </span>
      {/* The status's own column is hidden on a phone. */}
      <span className="mt-1 sm:hidden">
        <ScheduleStatusBadge status={item.status} />
      </span>
    </div>
  );
}

/** "4 000 000 UZS" and, under it, what is left (or was paid). */
function Amount({ item }: { item: PlannedListItem }) {
  const t = useTranslations();
  const sub =
    item.status === "PAID"
      ? item.overpaid !== "0"
        ? t("scheduledPayments.amount.ortiqcha", { overpaid: groupDigits(item.overpaid) })
        : null
      : item.status === "CANCELLED"
        ? null
        : item.paid !== "0"
          ? t("scheduledPayments.amount.qoldi", { left: groupDigits(item.left) })
          : item.awaitingApproval !== "0"
            ? t("scheduledPayments.amount.tasdiqlanmagan", { awaitingApproval: groupDigits(item.awaitingApproval) })
            : null;
  return (
    <span className="flex flex-col items-end tabular-nums">
      <span className={cn("font-medium", item.status === "CANCELLED" && "line-through")}>
        {formatMoney(item.amount, item.currency)}
      </span>
      {sub ? <span className="text-xs text-muted-foreground">{sub}</span> : null}
    </span>
  );
}

/** A link above the row's own; plain text for someone who can't open that page. */
function ParentLink({ href, children }: { href: string | null; children: ReactNode }) {
  if (!href) return children;
  return (
    <Link
      href={href}
      className="relative z-10 underline-offset-4 hover:text-foreground hover:underline"
    >
      {children}
    </Link>
  );
}

/** Under the list: every matching row summed, one line per currency. */
export function ScheduleTotals({
  totals,
  owedOnly,
}: {
  totals: ScheduleTotal[];
  /** The filter shows only what is still owed: "left" is the headline. */
  owedOnly: boolean;
}) {
  const t = useTranslations();
  if (totals.length === 0) return null;
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-2 rounded-lg border bg-card px-4 py-3 text-sm">
      {totals.map((total) => (
        <div key={total.currency} className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">{owedOnly ? t("scheduledPayments.scheduleTotals.tolanishiKerak") : t("scheduledPayments.scheduleTotals.qoldiq")}</dt>
          <dd className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="text-lg font-semibold">{formatMoney(total.left, total.currency)}</span>
            <span className="text-muted-foreground">
              {t("scheduledPayments.scheduleTotals.danTolangan", { amount: groupDigits(total.amount), paid: groupDigits(total.paid) })}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ScheduleEmpty({
  filters,
  onResetFilters,
}: Pick<ScheduleTableProps, "filters" | "onResetFilters">) {
  const t = useTranslations();
  const filtered = hasActiveScheduleFilters(filters);
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">{filtered ? <SearchX /> : <CalendarClockIcon />}</EmptyMedia>
        <EmptyTitle>{filtered ? t("common.hechNarsaTopilmadi") : t("scheduledPayments.scheduleEmpty.kutilayotganTolovYoq")}</EmptyTitle>
        <EmptyDescription>
          {filtered
            ? t("scheduledPayments.scheduleEmpty.boshqaSozBilanQidirib")
            : t("scheduledPayments.scheduleEmpty.tolovlarBuyurtmaSahifasiningTolov")}
        </EmptyDescription>
      </EmptyHeader>
      {filtered ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            {t("common.filtrlarniTozalash")}
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
}

/** Placeholder rows while the first page loads. */
export function ScheduleTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {withToolbar ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-full sm:w-64" />
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-42" />
          <Skeleton className="h-8 w-36" />
        </div>
      ) : null}
      <div className="flex flex-col gap-2 rounded-lg border p-4">
        {Array.from({ length: 6 }, (_, row) => (
          <Skeleton key={row} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
