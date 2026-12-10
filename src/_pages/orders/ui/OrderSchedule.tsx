"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CalendarPlusIcon, CircleAlert, LinkIcon, TriangleAlertIcon } from "lucide-react";
import {
  PlannedDue,
  ScheduleStatusBadge,
  dueText,
  plannedTitle,
  scheduleQueries,
  type LinkedIncome,
  type OrderSchedule as Schedule,
  type ScheduleItem,
} from "@/entities/scheduled-payment";
import {
  LinkIncomeDialog,
  PlannedActions,
  PlannedFormDialog,
} from "@/features/manage-scheduled-payment";
import { ApiError, useSession, ERROR_KEYS } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { scheduledPaymentRoute, transactionRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate, formatDateOnly } from "@/shared/lib/format-date";
import { formatMoney, groupDigits } from "@/shared/lib/money";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { Skeleton } from "@/shared/ui/skeleton";
import { orderAccess } from "../model/order-access";
import { useCurrentOrder } from "../model/order-context";
import { useTranslations } from "next-intl";

/**
 * "Toʻlov jadvali" tab (/orders/[id]/schedule): when the client is expected to pay which part
 * of the price, what came in against each part, and money not matched to any part yet.
 */
export function OrderSchedule() {
  const t = useTranslations();
  const order = useCurrentOrder();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  const query = useQuery({
    ...scheduleQueries.ofOrder(order.id),
    enabled: hasPermission(permissions, "payment_schedule.read"),
  });
  const [planning, setPlanning] = useState(false);
  const [linking, setLinking] = useState<LinkedIncome | null>(null);

  if (!hasPermission(permissions, "payment_schedule.read")) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
          <EmptyDescription>{t("orders.orderSchedule.tolovJadvaliniKorishUchun")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (query.isPending) return <ScheduleSkeleton />;
  if (query.isError) {
    return (
      <Alert variant="destructive" className="max-w-4xl">
        <CircleAlert />
        <AlertTitle>{t("orders.orderSchedule.tolovJadvaliniYuklabBolmadi")}</AlertTitle>
        <AlertDescription>
          {query.error instanceof ApiError ? t(ERROR_KEYS.server) : t(ERROR_KEYS.network)}
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}>
            {t("common.qaytaUrinish")}
          </Button>
        </AlertAction>
      </Alert>
    );
  }

  const schedule = query.data;
  const archived = orderAccess(order, permissions).archived;
  const cancelled = order.status === "CANCELLED";
  const canPlan = hasPermission(permissions, "payment_schedule.create") && !archived && !cancelled;
  const canLink = hasPermission(permissions, "payment_schedule.update") && !archived;
  const planButton = canPlan ? (
    <Button onClick={() => setPlanning(true)}>
      <CalendarPlusIcon data-icon="inline-start" />
      {t("orders.orderSchedule.tolovniRejalashtirish")}
    </Button>
  ) : null;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      {schedule.items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarPlusIcon />
            </EmptyMedia>
            <EmptyTitle>{t("orders.orderSchedule.tolovJadvaliBosh")}</EmptyTitle>
            <EmptyDescription>
              {t("orders.orderSchedule.mijozNiQachonVa", { agreedAmount: formatMoney(schedule.agreedAmount, schedule.currency) })}
            </EmptyDescription>
          </EmptyHeader>
          {planButton || cancelled ? (
            <EmptyContent>
              {planButton ?? (
                <span className="text-sm text-muted-foreground">
                  {t("orders.orderSchedule.buyurtmaBekorQilinganAvval")}
                </span>
              )}
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <>
          <Summary schedule={schedule} action={planButton} />
          <ItemsCard
            schedule={schedule}
            agreedAt={order.agreedAt}
            permissions={permissions}
            canLink={canLink}
            onLink={setLinking}
          />
        </>
      )}
      {schedule.unmatchedPayments.length > 0 ? (
        <UnmatchedCard
          schedule={schedule}
          canLink={canLink && schedule.items.length > 0}
          onLink={setLinking}
        />
      ) : null}

      {canPlan ? (
        <PlannedFormDialog
          mode="create"
          order={{ id: order.id, moduleName: order.moduleName, agreedAt: order.agreedAt }}
          schedule={schedule}
          open={planning}
          onOpenChange={setPlanning}
        />
      ) : null}
      {canLink ? (
        <LinkIncomeDialog
          income={linking}
          schedule={schedule}
          open={linking !== null}
          onOpenChange={(open) => !open && setLinking(null)}
        />
      ) : null}
    </div>
  );
}

/** The totals: agreed, planned, paid, the next payment; a warning when the plan doesn't add up. */
function Summary({ schedule, action }: { schedule: Schedule; action: ReactNode }) {
  const t = useTranslations();
  const { currency, unplanned, nextExpected } = schedule;
  const next = nextExpected
    ? schedule.items.find((item) => item.id === nextExpected.id)
    : undefined;
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <CardTitle>{t("orders.summary.tolovRejasi")}</CardTitle>
          <CardDescription>{t("orders.summary.holatVaQoldiqHar")}</CardDescription>
        </div>
        {action}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          <Stat label={t("common.kelishilgan")}>{formatMoney(schedule.agreedAmount, currency)}</Stat>
          <Stat label={t("orders.summary.rejalashtirilgan")}>{formatMoney(schedule.planned, currency)}</Stat>
          <Stat label={t("orders.summary.tolangan")}>{formatMoney(schedule.paid, currency)}</Stat>
          <Stat label={t("orders.summary.keyingiTolov")}>
            {nextExpected && next ? (
              <span className="flex flex-col">
                <Link
                  href={scheduledPaymentRoute(next.id)}
                  className="underline-offset-4 hover:underline"
                >
                  {formatMoney(nextExpected.left, currency)}
                </Link>
                <span
                  className={cn(
                    "text-xs font-normal",
                    nextExpected.status === "OVERDUE" ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {nextExpected.dueOn ? formatDateOnly(nextExpected.dueOn) : dueText(t, next.due)}
                  {nextExpected.status === "OVERDUE" ? t("orders.summary.muddatiOtgan") : ""}
                </span>
              </span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </Stat>
        </dl>
        {unplanned !== "0" ? (
          <Alert className="border-warning/30">
            <TriangleAlertIcon className="text-warning" />
            <AlertTitle className="tabular-nums">
              {unplanned.startsWith("-")
                ? t("orders.summary.kelishilgandanKopRejalashtirilgan", { value: formatMoney(unplanned.slice(1), currency) })
                : t("orders.summary.haliRejalashtirilmagan", { unplanned: formatMoney(unplanned, currency) })}
            </AlertTitle>
            <AlertDescription>
              {unplanned.startsWith("-")
                ? t("orders.summary.rejadagiTolovlarSummasiniYoki")
                : t("orders.summary.rejadagiTolovlarJamiKelishilgan")}
            </AlertDescription>
          </Alert>
        ) : null}
        {schedule.unmatchedPaid !== "0" ? (
          <p className="text-sm text-muted-foreground tabular-nums">
            {t("orders.summary.tolanganningQismiHechQaysi", { unmatchedPaid: formatMoney(schedule.unmatchedPaid, currency) })}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

/** Each planned payment: its stage, due date, status, what came in against it. */
function ItemsCard({
  schedule,
  agreedAt,
  permissions,
  canLink,
  onLink,
}: {
  schedule: Schedule;
  agreedAt: string;
  permissions: readonly string[];
  canLink: boolean;
  onLink: (income: LinkedIncome) => void;
}) {
  const t = useTranslations();
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>{t("orders.itemsCard.rejadagiTolovlar")}</CardTitle>
      </CardHeader>
      <ul className="divide-y border-t">
        {schedule.items.map((item) => (
          <li
            key={item.id}
            className={cn(
              "relative flex flex-col gap-2 px-(--card-spacing) py-3 last:rounded-b-xl hover:bg-muted/50 sm:flex-row sm:items-start sm:gap-4",
              item.status === "CANCELLED" && "text-muted-foreground",
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={scheduledPaymentRoute(item.id)}
                  className="font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
                >
                  {plannedTitle(t, item)}
                </Link>
                <ScheduleStatusBadge status={item.status} />
              </div>
              {item.note ? <p className="text-sm text-muted-foreground">{item.note}</p> : null}
              {item.cancelReason ? (
                <p className="text-sm text-muted-foreground">{t("orders.itemsCard.bekorQilishSababi", { cancelReason: item.cancelReason })}</p>
              ) : null}
              <LinkedPayments item={item} currency={schedule.currency} canLink={canLink} onLink={onLink} />
            </div>
            <PlannedDue item={item} className="text-sm sm:w-36" />
            <div className="flex items-start justify-between gap-2 sm:w-52 sm:justify-end">
              <Amounts item={item} />
              <PlannedActions item={item} permissions={permissions} agreedAt={agreedAt} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** "4 000 000 UZS" and, under it, what was paid and what is left. */
function Amounts({ item }: { item: ScheduleItem }) {
  const t = useTranslations();
  const parts = [
    item.paid !== "0" ? t("orders.amounts.tolandi", { paid: groupDigits(item.paid) }) : null,
    item.awaitingApproval !== "0" ? t("orders.amounts.tasdiqlanmagan", { awaitingApproval: groupDigits(item.awaitingApproval) }) : null,
    item.overpaid !== "0" ? t("orders.amounts.ortiqcha", { overpaid: groupDigits(item.overpaid) }) : null,
    item.left !== "0" && item.paid !== "0" && item.status !== "CANCELLED"
      ? t("orders.amounts.qoldi", { left: groupDigits(item.left) })
      : null,
  ].filter(Boolean);
  return (
    <div className="flex flex-col items-end text-right tabular-nums">
      <span
        className={cn("text-sm font-semibold", item.status === "CANCELLED" && "line-through")}
      >
        {formatMoney(item.amount, item.currency)}
      </span>
      {parts.length > 0 ? (
        <span className="text-xs text-muted-foreground">{parts.join(", ")}</span>
      ) : null}
    </div>
  );
}

/** The incomes matched to a planned payment, each a link, with "move" for those who may link. */
function LinkedPayments({
  item,
  currency,
  canLink,
  onLink,
}: {
  item: ScheduleItem;
  currency: Schedule["currency"];
  canLink: boolean;
  onLink: (income: LinkedIncome) => void;
}) {
  const t = useTranslations();
  if (item.payments.length === 0) return null;
  return (
    <ul className="relative z-10 flex flex-wrap gap-1.5">
      {item.payments.map((payment) => (
        <li key={payment.transactionId} className="flex items-center">
          <Badge variant="outline" className="h-6 gap-1.5 rounded-md font-normal tabular-nums">
            <Link href={transactionRoute(payment.transactionId)} className="hover:underline">
              {formatDate(payment.paidAt)}: {formatMoney(payment.amount, currency)}
            </Link>
            {payment.status === "DRAFT" ? (
              <span className="text-warning">{t("orders.linkedPayments.qoralama")}</span>
            ) : null}
            {canLink ? (
              <button
                type="button"
                className="-mr-1 rounded-sm px-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={t("orders.linkedPayments.boshqaRejadagiTolovgaOtkazish")}
                title={t("orders.linkedPayments.boshqaRejadagiTolovgaOtkazish")}
                onClick={() => onLink(payment)}
              >
                <LinkIcon className="size-3" />
              </button>
            ) : null}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/** Money that came in but isn't matched to a planned payment yet. */
function UnmatchedCard({
  schedule,
  canLink,
  onLink,
}: {
  schedule: Schedule;
  canLink: boolean;
  onLink: (income: LinkedIncome) => void;
}) {
  const t = useTranslations();
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>{t("orders.unmatchedCard.boglanmaganTolovlar")}</CardTitle>
        <CardDescription>
          {t("orders.unmatchedCard.kelganLekinHechQaysi")}
        </CardDescription>
      </CardHeader>
      <ul className="divide-y border-t">
        {schedule.unmatchedPayments.map((payment) => (
          <li
            key={payment.transactionId}
            className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-(--card-spacing) py-3 last:rounded-b-xl hover:bg-muted/50"
          >
            <div className="flex min-w-0 flex-col">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={transactionRoute(payment.transactionId)}
                  className="text-sm font-medium tabular-nums outline-none after:absolute after:inset-0 focus-visible:underline"
                >
                  {formatMoney(payment.amount, schedule.currency)}
                </Link>
                {payment.status === "DRAFT" ? <Badge variant="secondary">{t("common.qoralama")}</Badge> : null}
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatDate(payment.paidAt)}
              </span>
            </div>
            {canLink ? (
              <Button
                variant="outline"
                size="sm"
                className="relative z-10"
                onClick={() => onLink(payment)}
              >
                <LinkIcon data-icon="inline-start" />
                {t("orders.unmatchedCard.boglash")}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ScheduleSkeleton() {
  return (
    <div className="flex max-w-4xl flex-col gap-6" aria-busy>
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  );
}
