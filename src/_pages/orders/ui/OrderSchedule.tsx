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
import { ApiError, NETWORK_ERROR_TEXT, SERVER_ERROR_TEXT, useSession } from "@/shared/api";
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

/**
 * "Toʻlov jadvali" tab (/orders/[id]/schedule): when the client is expected to pay which part
 * of the price, what came in against each part, and money not matched to any part yet.
 */
export function OrderSchedule() {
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
          <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
          <EmptyDescription>Toʻlov jadvalini koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (query.isPending) return <ScheduleSkeleton />;
  if (query.isError) {
    return (
      <Alert variant="destructive" className="max-w-4xl">
        <CircleAlert />
        <AlertTitle>Toʻlov jadvalini yuklab boʻlmadi</AlertTitle>
        <AlertDescription>
          {query.error instanceof ApiError ? SERVER_ERROR_TEXT : NETWORK_ERROR_TEXT}
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}>
            Qayta urinish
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
      Toʻlovni rejalashtirish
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
            <EmptyTitle>Toʻlov jadvali boʻsh</EmptyTitle>
            <EmptyDescription>
              Mijoz {formatMoney(schedule.agreedAmount, schedule.currency)} ni qachon va qancha
              qismlarda toʻlashini rejalashtiring: aniq sanada yoki ish qabul qilingandan keyin.
              Muddati oʻtgan toʻlovlar oʻzi belgilanadi.
            </EmptyDescription>
          </EmptyHeader>
          {planButton || cancelled ? (
            <EmptyContent>
              {planButton ?? (
                <span className="text-sm text-muted-foreground">
                  Buyurtma bekor qilingan: avval uni qayta oching.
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
  const { currency, unplanned, nextExpected } = schedule;
  const next = nextExpected
    ? schedule.items.find((item) => item.id === nextExpected.id)
    : undefined;
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Toʻlov rejasi</CardTitle>
          <CardDescription>Holat va qoldiq har safar yangidan hisoblanadi.</CardDescription>
        </div>
        {action}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          <Stat label="Kelishilgan">{formatMoney(schedule.agreedAmount, currency)}</Stat>
          <Stat label="Rejalashtirilgan">{formatMoney(schedule.planned, currency)}</Stat>
          <Stat label="Toʻlangan">{formatMoney(schedule.paid, currency)}</Stat>
          <Stat label="Keyingi toʻlov">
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
                  {nextExpected.dueOn ? formatDateOnly(nextExpected.dueOn) : dueText(next.due)}
                  {nextExpected.status === "OVERDUE" ? ", muddati oʻtgan" : ""}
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
                ? `Kelishilgandan ${formatMoney(unplanned.slice(1), currency)} koʻp rejalashtirilgan`
                : `${formatMoney(unplanned, currency)} hali rejalashtirilmagan`}
            </AlertTitle>
            <AlertDescription>
              {unplanned.startsWith("-")
                ? "Rejadagi toʻlovlar summasini yoki buyurtma narxini tekshiring."
                : "Rejadagi toʻlovlar jami kelishilgan narxga teng boʻlishi kerak."}
            </AlertDescription>
          </Alert>
        ) : null}
        {schedule.unmatchedPaid !== "0" ? (
          <p className="text-sm text-muted-foreground tabular-nums">
            Toʻlanganning {formatMoney(schedule.unmatchedPaid, currency)} qismi hech qaysi rejadagi
            toʻlovga bogʻlanmagan.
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
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>Rejadagi toʻlovlar</CardTitle>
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
                  {plannedTitle(item)}
                </Link>
                <ScheduleStatusBadge status={item.status} />
              </div>
              {item.note ? <p className="text-sm text-muted-foreground">{item.note}</p> : null}
              {item.cancelReason ? (
                <p className="text-sm text-muted-foreground">Bekor qilish sababi: {item.cancelReason}</p>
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
  const parts = [
    item.paid !== "0" ? `${groupDigits(item.paid)} toʻlandi` : null,
    item.awaitingApproval !== "0" ? `${groupDigits(item.awaitingApproval)} tasdiqlanmagan` : null,
    item.overpaid !== "0" ? `${groupDigits(item.overpaid)} ortiqcha` : null,
    item.left !== "0" && item.paid !== "0" && item.status !== "CANCELLED"
      ? `${groupDigits(item.left)} qoldi`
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
              <span className="text-warning">qoralama</span>
            ) : null}
            {canLink ? (
              <button
                type="button"
                className="-mr-1 rounded-sm px-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Boshqa rejadagi toʻlovga oʻtkazish"
                title="Boshqa rejadagi toʻlovga oʻtkazish"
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
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>Bogʻlanmagan toʻlovlar</CardTitle>
        <CardDescription>
          Kelgan, lekin hech qaysi rejadagi toʻlovga bogʻlanmagan pul. Qaysi toʻlov uchun
          ekanini tanlang.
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
                {payment.status === "DRAFT" ? <Badge variant="secondary">Qoralama</Badge> : null}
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
                Bogʻlash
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
