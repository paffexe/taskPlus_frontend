"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { dueText, type PlannedCard } from "@/entities/scheduled-payment";
import { useSession } from "@/shared/api";
import { hasScopedPermission } from "@/shared/auth";
import { orderScheduleRoute, transactionRoute } from "@/shared/config";
import { formatDate, formatDateOnly } from "@/shared/lib/format-date";
import { formatMoney } from "@/shared/lib/money";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { useCurrentPlanned } from "../model/planned-context";
import { useTranslations } from "next-intl";

/** "Umumiy" tab (/transactions/schedule/[id]): how much, when, and what came in against it. */
export function PlannedOverview() {
  const t = useTranslations();
  const planned = useCurrentPlanned();
  const { user } = useSession();
  const seesOrder = hasScopedPermission(user?.permissions ?? [], "orders.read");
  return (
    <div className="grid max-w-4xl gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t("common.summa")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Progress planned={planned} />
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Row label={t("scheduledPayments.plannedOverview.rejada")}>{formatMoney(planned.amount, planned.currency)}</Row>
            <Row label={t("scheduledPayments.plannedOverview.tolangan")}>{formatMoney(planned.paid, planned.currency)}</Row>
            <Row label={t("scheduledPayments.plannedOverview.qoldi")}>{formatMoney(planned.left, planned.currency)}</Row>
            {planned.awaitingApproval !== "0" ? (
              <Row label={t("scheduledPayments.plannedOverview.tasdiqlanmagan")}>
                <span className="text-warning">
                  {formatMoney(planned.awaitingApproval, planned.currency)}
                </span>
              </Row>
            ) : null}
            {planned.overpaid !== "0" ? (
              <Row label={t("scheduledPayments.plannedOverview.ortiqcha")}>{formatMoney(planned.overpaid, planned.currency)}</Row>
            ) : null}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("common.muddat")}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Row label={t("scheduledPayments.plannedOverview.rejada")}>{dueText(t, planned.due)}</Row>
            {/* A fixed date is the plan itself; "after acceptance" gets its date later. */}
            {planned.due.kind === "AFTER_ACCEPTANCE" ? (
              <Row label={t("scheduledPayments.plannedOverview.tolovSanasi")}>
                {planned.dueOn ? (
                  formatDateOnly(planned.dueOn)
                ) : (
                  <Muted>{t("scheduledPayments.plannedOverview.qabuldanKeyinAniqlanadi")}</Muted>
                )}
              </Row>
            ) : null}
            <Row label={t("common.kechikish")}>
              {planned.daysLate ? (
                <span className="text-destructive">{t("common.daysCount", { daysLate: planned.daysLate })}</span>
              ) : (
                <Muted>{t("common.yoq")}</Muted>
              )}
            </Row>
            <Row label={t("scheduledPayments.plannedOverview.rejalashtirilgan")}>{formatDate(planned.createdAt)}</Row>
          </dl>
        </CardContent>
      </Card>

      <Card className="gap-0 pb-0 md:col-span-2">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-4">
          <div className="flex flex-col gap-1.5">
            <CardTitle>{t("scheduledPayments.plannedOverview.boglanganTolovlar")}</CardTitle>
            <CardDescription>
              {t("scheduledPayments.plannedOverview.shuRejadagiTolovUchun")}
            </CardDescription>
          </div>
          {seesOrder ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={orderScheduleRoute(planned.order.id)}>{t("scheduledPayments.plannedOverview.buyurtmaJadvali")}</Link>
            </Button>
          ) : null}
        </CardHeader>
        <div className="border-t">
          {planned.payments.length === 0 ? (
            <p className="px-(--card-spacing) py-4 text-sm text-muted-foreground">
              {t("scheduledPayments.plannedOverview.haliHechQandayTolov")}
            </p>
          ) : (
            <ul className="divide-y">
              {planned.payments.map((payment) => (
                <li
                  key={payment.transactionId}
                  className="relative flex items-center justify-between gap-4 px-(--card-spacing) py-3 last:rounded-b-xl hover:bg-muted/50"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={transactionRoute(payment.transactionId)}
                      className="text-sm font-medium tabular-nums outline-none after:absolute after:inset-0 focus-visible:underline"
                    >
                      {formatDate(payment.paidAt)}
                    </Link>
                    {payment.status === "DRAFT" ? <Badge variant="secondary">{t("common.qoralama")}</Badge> : null}
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatMoney(payment.amount, planned.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      {planned.note ? (
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>{t("common.izoh")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm break-words whitespace-pre-line">{planned.note}</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function Progress({ planned }: { planned: PlannedCard }) {
  const t = useTranslations();
  // For the bar only: a float is close enough.
  const percent = Math.min(100, Math.max(0, (Number(planned.paid) / Number(planned.amount)) * 100));
  return (
    <div
      role="progressbar"
      aria-label={t("scheduledPayments.progress.tolanganQismi")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      className="h-2 overflow-hidden rounded-full bg-muted"
    >
      <div className="h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{children}</dd>
    </div>
  );
}

function Muted({ children }: { children: ReactNode }) {
  return <span className="font-normal text-muted-foreground">{children}</span>;
}
