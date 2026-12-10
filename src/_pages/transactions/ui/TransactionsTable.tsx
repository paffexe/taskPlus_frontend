import type { ReactNode } from "react";
import Link from "next/link";
import { CircleCheckBigIcon, SearchX, WalletIcon } from "lucide-react";
import {
  TransactionAmount,
  TransactionStatusBadge,
  paymentMethodLabels,
  transactionSubtitle,
  transactionTitle,
  type TransactionListItem,
  type TransactionSortField,
} from "@/entities/transaction";
import { TransactionRowActions } from "@/features/manage-transaction";
import { transactionRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate, formatDateTime } from "@/shared/lib/format-date";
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
import { useTranslations } from "next-intl";

type TransactionsTableProps = {
  items: TransactionListItem[];
  permissions: readonly string[];
  sorting: TableSorting<TransactionSortField>;
  /** The approval page: no status column, every row is a draft. */
  draftsOnly: boolean;
  /** Nothing found because of search or filters. */
  filtered: boolean;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
};

export function TransactionsTable({
  items,
  permissions,
  sorting,
  draftsOnly,
  filtered,
  isUpdating,
  onResetFilters,
}: TransactionsTableProps) {
  const t = useTranslations();
  if (items.length === 0) {
    return filtered ? (
      <EmptyState
        icon={<SearchX />}
        title={t("common.hechNarsaTopilmadi")}
        text={t("transactions.transactionsTable.boshqaSozBilanQidirib")}
      >
        <Button variant="outline" size="sm" onClick={onResetFilters}>
          {t("common.filtrlarniTozalash")}
        </Button>
      </EmptyState>
    ) : draftsOnly ? (
      <EmptyState
        icon={<CircleCheckBigIcon />}
        title={t("transactions.transactionsTable.hammasiTasdiqlangan")}
        text={t("transactions.transactionsTable.yangiQoralamalarShuYerda")}
      />
    ) : (
      <EmptyState
        icon={<WalletIcon />}
        title={t("transactions.transactionsTable.tranzaksiyalarYoq")}
        text={t("transactions.transactionsTable.mijozlardanKelganPulXarajatlar")}
      />
    );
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
            <TableHead>{t("transactions.transactionsTable.tranzaksiya")}</TableHead>
            <TableHead className="hidden lg:table-cell">{t("transactions.transactionsTable.usul")}</TableHead>
            <SortableTableHead field="paidAt" sorting={sorting} className="hidden sm:table-cell">
              {t("transactions.transactionsTable.sana")}
            </SortableTableHead>
            {draftsOnly ? null : <TableHead className="hidden md:table-cell">{t("common.holat")}</TableHead>}
            <SortableTableHead field="amount" sorting={sorting} className="text-right">
              {t("common.summa")}
            </SortableTableHead>
            <TableHead>
              <span className="sr-only">{t("common.amallar")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            // The title link stretches over the whole row, so any click on it opens the page.
            <TableRow key={item.id} className="relative cursor-pointer">
              <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                {item.id}
              </TableCell>
              <TableCell className="min-w-28 whitespace-normal sm:min-w-40">
                <div className="flex min-w-0 flex-col">
                  <Link
                    href={transactionRoute(item.id)}
                    className="font-medium break-words outline-none after:absolute after:inset-0 focus-visible:underline"
                  >
                    {transactionTitle(t, item)}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {transactionSubtitle(t, item)}
                    {/* The date's own column is hidden on a phone. */}
                    <span className="tabular-nums sm:hidden">, {formatDate(item.paidAt)}</span>
                  </span>
                  {/* So is the status. */}
                  {!draftsOnly && item.status === "DRAFT" ? (
                    <span className="mt-1 md:hidden">
                      <TransactionStatusBadge item={item} />
                    </span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="hidden text-muted-foreground lg:table-cell">
                {item.method ? paymentMethodLabels(t)[item.method] : "—"}
              </TableCell>
              <TableCell
                className="hidden text-muted-foreground tabular-nums sm:table-cell"
                title={formatDateTime(item.paidAt)}
              >
                {formatDate(item.paidAt)}
              </TableCell>
              {draftsOnly ? null : (
                <TableCell className="hidden md:table-cell">
                  <TransactionStatusBadge item={item} />
                </TableCell>
              )}
              <TableCell className="text-right">
                <TransactionAmount item={item} />
              </TableCell>
              <TableCell className="w-0">
                <TransactionRowActions transaction={item} permissions={permissions} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
      {children ? <EmptyContent>{children}</EmptyContent> : null}
    </Empty>
  );
}

/** Placeholder rows while the first page loads. */
export function TransactionsSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-lg border p-4" aria-busy>
      {Array.from({ length: 6 }, (_, row) => (
        <Skeleton key={row} className="h-10 w-full" />
      ))}
    </div>
  );
}
