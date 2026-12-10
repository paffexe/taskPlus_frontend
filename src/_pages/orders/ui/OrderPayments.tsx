"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import type { OrderCard } from "@/entities/order";
import {
  MAX_PAGE_SIZE,
  TransactionAmount,
  TransactionStatusBadge,
  paymentMethodLabels,
  paymentStageLabels,
  transactionQueries,
  type PaymentSummary,
  type TransactionListItem,
} from "@/entities/transaction";
import { TransactionFormDialog, TransactionRowActions } from "@/features/manage-transaction";
import { useSession } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { orderPaymentsRoute, transactionRoute } from "@/shared/config";
import { formatDate } from "@/shared/lib/format-date";
import { absMoney, formatMoney, groupDigits } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/ui/empty";
import { Skeleton } from "@/shared/ui/skeleton";
import { orderAccess } from "../model/order-access";
import { useCurrentOrder } from "../model/order-context";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** Either half of the tab: the amounts, or the payments themselves. */
export function canSeePayments(permissions: readonly string[]): boolean {
  return (
    hasPermission(permissions, "orders.read_amounts") ||
    hasScopedPermission(permissions, "transactions.read")
  );
}

/** "Toʻlovlar" tab (/orders/[id]/payments): what is owed, what was paid, what was spent. */
export function OrderPayments() {
  const t = useTranslations();
  const order = useCurrentOrder();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  if (!canSeePayments(permissions)) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
          <EmptyDescription>{t("orders.orderPayments.tolovlarniKorishUchunRuxsatingiz")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {hasPermission(permissions, "orders.read_amounts") ? (
        <Card>
          <CardContent>
            <PaymentProgress orderId={order.id} />
          </CardContent>
        </Card>
      ) : null}
      {hasScopedPermission(permissions, "transactions.read") ? (
        <OrderTransactions order={order} permissions={permissions} />
      ) : null}
    </div>
  );
}

/** "Toʻlovlar" on the overview: the same progress, with a way to the tab. */
export function OrderPaymentsCard({
  order,
  permissions,
}: {
  order: OrderCard;
  permissions: readonly string[];
}) {
  const t = useTranslations();
  if (!hasPermission(permissions, "orders.read_amounts")) return null;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle>{t("orders.orderPaymentsCard.tolovlar")}</CardTitle>
        <Button variant="outline" size="sm" asChild>
          <Link href={orderPaymentsRoute(order.id)}>{t("orders.orderPaymentsCard.tolovlargaOtish")}</Link>
        </Button>
      </CardHeader>
      <CardContent>
        <PaymentProgress orderId={order.id} />
      </CardContent>
    </Card>
  );
}

function PaymentProgress({ orderId }: { orderId: number }) {
  const t = useTranslations();
  const query = useQuery(transactionQueries.orderSummary(orderId));
  if (query.data) return <Progress summary={query.data} />;
  if (query.isError) {
    return (
      <LoadError onRetry={() => void query.refetch()} busy={query.isFetching}>
        {t("orders.paymentProgress.tolovHolatiniYuklabBolmadi")}
      </LoadError>
    );
  }
  return <Skeleton className="h-20 w-full" aria-busy />;
}

function Progress({ summary }: { summary: PaymentSummary }) {
  const t = useTranslations();
  const { agreedAmount, paid, owed, currency, draftsCount } = summary;
  const overpaid = owed.startsWith("-");
  // For the bar only: a float is close enough.
  const percent = Math.min(100, Math.max(0, (Number(paid) / Number(agreedAmount)) * 100));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div className="flex flex-col">
          <span className="text-sm text-muted-foreground">
            {overpaid ? t("orders.progress.mijozOrtiqchaTolagan") : t("orders.progress.mijozYanaTolashiKerak")}
          </span>
          <span className="text-2xl font-semibold tracking-tight tabular-nums">
            {formatMoney(absMoney(owed), currency)}
          </span>
        </div>
        <span className="text-sm text-muted-foreground tabular-nums">
          {t("orders.progress.danTolangan", { agreedAmount: groupDigits(agreedAmount), paid: groupDigits(paid) })}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={t("orders.progress.tolanganQismi")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
      </div>
      {draftsCount > 0 ? (
        <span className="text-sm text-warning">
          {t("orders.progress.taTolovHaliTasdiqlanmagan", { draftsCount })}
        </span>
      ) : null}
    </div>
  );
}

/** The client's payments and the order's expenses, each with its reversals. */
function OrderTransactions({
  order,
  permissions,
}: {
  order: OrderCard;
  permissions: readonly string[];
}) {
  const t = useTranslations();
  const query = useQuery(
    transactionQueries.list({
      orderId: order.id,
      sort: { field: "paidAt", order: "desc" },
      page: 1,
      pageSize: MAX_PAGE_SIZE,
    }),
  );
  // Kept while the dialog closes, so its text doesn't change on the way out.
  const [type, setType] = useState<"INCOME" | "EXPENSE">("INCOME");
  const [open, setOpen] = useState(false);

  const canAdd =
    hasPermission(permissions, "transactions.create") && !orderAccess(order, permissions).archived;
  const addButton = (next: typeof type, label: string) =>
    canAdd ? (
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setType(next);
          setOpen(true);
        }}
      >
        <PlusIcon data-icon="inline-start" />
        {label}
      </Button>
    ) : null;

  const items = query.data?.items ?? [];
  const isIncome = (item: TransactionListItem) =>
    item.type === "INCOME" || item.reversed?.type === "INCOME";

  return (
    <>
      <TransactionsCard
        title={t("orders.orderTransactions.mijozTolovlari")}
        action={addButton("INCOME", t("orders.orderTransactions.tolovQoshish"))}
        empty={t("orders.orderTransactions.mijozHaliTolamagan")}
        items={items.filter(isIncome)}
        query={query}
        permissions={permissions}
      />
      <TransactionsCard
        title={t("orders.orderTransactions.xarajatlar")}
        action={addButton("EXPENSE", t("orders.orderTransactions.xarajatQoshish"))}
        empty={t("orders.orderTransactions.buBuyurtmaUchunXarajat")}
        items={items.filter((item) => !isIncome(item))}
        query={query}
        permissions={permissions}
      />
      {query.data && query.data.total > items.length ? (
        <p className="text-sm text-muted-foreground">
          {t("orders.orderTransactions.faqatOxirgiTasiKorsatildi", { itemsCount: items.length, total: query.data.total })}
        </p>
      ) : null}
      {canAdd ? (
        <TransactionFormDialog
          type={type}
          order={{
            id: order.id,
            moduleName: order.moduleName,
            client: order.client,
            currency: order.currency,
          }}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}

function TransactionsCard({
  title,
  action,
  empty,
  items,
  query,
  permissions,
}: {
  title: string;
  action: ReactNode;
  empty: string;
  items: TransactionListItem[];
  query: { isPending: boolean; isError: boolean; isFetching: boolean; data?: unknown; refetch: () => unknown };
  permissions: readonly string[];
}) {
  const t = useTranslations();
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-4">
        <CardTitle>{title}</CardTitle>
        {action}
      </CardHeader>
      <div className="border-t">
        {query.isPending ? (
          <div className="px-(--card-spacing) py-4" aria-busy>
            <Skeleton className="h-9 w-full" />
          </div>
        ) : query.isError && !query.data ? (
          <div className="px-(--card-spacing) py-4">
            <LoadError onRetry={() => void query.refetch()} busy={query.isFetching}>
              {t("common.royxatniYuklabBolmadi")}
            </LoadError>
          </div>
        ) : items.length === 0 ? (
          <p className="px-(--card-spacing) py-4 text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="divide-y">
            {items.map((item) => (
              <li
                key={item.id}
                className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-(--card-spacing) py-3 last:rounded-b-xl hover:bg-muted/50"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={transactionRoute(item.id)}
                      className="text-sm font-medium break-words outline-none after:absolute after:inset-0 focus-visible:underline"
                    >
                      {rowTitle(t, item)}
                    </Link>
                    {item.status === "DRAFT" ? <TransactionStatusBadge item={item} /> : null}
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {formatDate(item.paidAt)}
                    {item.method ? `, ${paymentMethodLabels(t)[item.method]}` : ""}
                    {item.reason ? `, ${item.reason}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <TransactionRowActions transaction={item} permissions={permissions} />
                  <TransactionAmount item={item} className="text-sm" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

/** Inside an order, its name says nothing: the stage or what was bought does. */
function rowTitle(t: Translator, item: TransactionListItem): string {
  if (item.type === "REVERSAL") {
    return item.reversed?.type === "INCOME" ? t("orders.orderPayments.mijozgaQaytarildi") : t("orders.orderPayments.xarajatQaytarildi");
  }
  if (item.type === "INCOME") {
    return item.stage ? t("orders.orderPayments.stagePayment", { value: paymentStageLabels(t)[item.stage] }) : t("orders.orderPayments.payment");
  }
  return item.description ?? t("orders.orderPayments.xarajat");
}

function LoadError({
  onRetry,
  busy,
  children,
}: {
  onRetry: () => void;
  busy: boolean;
  children: ReactNode;
}) {
  const t = useTranslations();
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="text-muted-foreground">{children}</span>
      <Button size="sm" variant="outline" onClick={onRetry} disabled={busy}>
        {t("common.qaytaUrinish")}
      </Button>
    </div>
  );
}
