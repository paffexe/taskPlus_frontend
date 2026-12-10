"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { requestQueries } from "@/entities/change-request";
import { ManagerName } from "@/entities/manager";
import { OrderTeamAvatars, workTypeLabels } from "@/entities/order";
import { useSession } from "@/shared/api";
import { hasScopedPermission } from "@/shared/auth";
import { changeRequestRoute, orderTeamRoute, ordersRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate, formatDateOnly } from "@/shared/lib/format-date";
import { formatMoney } from "@/shared/lib/money";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { useCurrentOrder } from "../model/order-context";
import { OrderPaymentsCard } from "./OrderPayments";
import { OrderShareCard } from "./OrderShare";
import { useTranslations } from "next-intl";

/** "Umumiy" tab (/orders/[id]): the note, who works on it, and every detail of the deal. */
export function OrderOverview() {
  const t = useTranslations();
  const order = useCurrentOrder();
  const { user } = useSession();
  const late = order.daysLate !== null && order.daysLate > 0;
  // The change request this order was made from, if it was (any work type: it can be edited).
  const request = useQuery({
    ...requestQueries.ofOrder(order.id),
    enabled: hasScopedPermission(user?.permissions ?? [], "change_requests.read"),
  });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("common.izoh")}</CardTitle>
            <CardDescription>{t("orders.orderOverview.mijozningTalablariVaKelishuv")}</CardDescription>
          </CardHeader>
          <CardContent>
            {order.note ? (
              <p className="text-sm whitespace-pre-line">{order.note}</p>
            ) : (
              <p className="text-sm text-muted-foreground">{t("orders.orderOverview.izohYozilmagan")}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <CardTitle>{t("common.jamoa")}</CardTitle>
              <CardDescription>
                {order.team.length > 0
                  ? t("orders.orderOverview.kishiIshlayapti", { length: order.team.length })
                  : t("orders.orderOverview.haliHechKimBiriktirilmagan")}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href={orderTeamRoute(order.id)}>{t("orders.orderOverview.jamoagaOtish")}</Link>
            </Button>
          </CardHeader>
          {order.team.length > 0 ? (
            <CardContent className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <OrderTeamAvatars team={order.team} />
              <span className="text-muted-foreground">
                {order.team.map((member) => member.user.fullName).join(", ")}
              </span>
            </CardContent>
          ) : null}
        </Card>

        <OrderPaymentsCard order={order} permissions={user?.permissions ?? []} />

        <OrderShareCard order={order} permissions={user?.permissions ?? []} />

      </div>

      <Card className="lg:sticky lg:top-6">
        <CardHeader>
          <CardTitle>{t("common.malumotlar")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {order.agreedAmount && order.currency ? (
            <div className="flex flex-col">
              <span className="text-2xl font-semibold tracking-tight tabular-nums">
                {formatMoney(order.agreedAmount, order.currency)}
              </span>
              <span className="text-sm text-muted-foreground">{t("common.kelishilganSumma")}</span>
            </div>
          ) : null}
          <dl className="flex flex-col gap-3 text-sm">
            <DetailRow label={t("common.xizmat")}>{order.service.name}</DetailRow>
            <DetailRow label={t("common.ishTuri")}>{workTypeLabels(t)[order.workType]}</DetailRow>
            <DetailRow label={t("orders.orderOverview.sotgan")}>
              <span className={cn(!order.soldBy.active && "text-muted-foreground")}>
                {order.soldBy.fullName}
                {order.soldBy.active ? "" : ` ${t("common.leftShort")}`}
              </span>
            </DetailRow>
            <DetailRow label={t("common.masulMenejer")}>
              <Link
                href={ordersRoute({ managerId: order.manager.id })}
                className="underline decoration-transparent underline-offset-4 hover:decoration-current"
              >
                <ManagerName manager={order.manager} className="justify-end" />
              </Link>
            </DetailRow>
            {request.data ? (
              <DetailRow label={t("common.sorov")}>
                <Link
                  href={changeRequestRoute(request.data.id)}
                  className="underline underline-offset-4"
                  title={request.data.title}
                >
                  {request.data.title}
                </Link>
              </DetailRow>
            ) : null}
            <Separator />
            <DetailRow label={t("common.kelishilgan")}>{formatDateOnly(order.agreedAt)}</DetailRow>
            <DetailRow label={order.status === "NEW" ? t("common.boshlanish") : t("orders.orderOverview.boshlangan")}>
              {dateOrDash(order.startedAt)}
            </DetailRow>
            <DetailRow label={t("common.muddat")}>{dateOrDash(order.deadline)}</DetailRow>
            <DetailRow label={t("orders.orderOverview.topshirilgan")}>{dateOrDash(order.deliveredAt)}</DetailRow>
            <DetailRow label={t("orders.orderOverview.qabulQilingan")}>{dateOrDash(order.acceptedAt)}</DetailRow>
            {order.daysLate !== null ? (
              <DetailRow label={t("common.kechikish")}>
                <span className={cn(late ? "text-destructive" : "text-success")}>
                  {late ? t("common.daysCount", { daysLate: order.daysLate }) : t("orders.orderOverview.ozVaqtida")}
                </span>
              </DetailRow>
            ) : null}
            <Separator />
            <DetailRow label={t("common.qoshilgan")}>{formatDate(order.createdAt)}</DetailRow>
            <DetailRow label={t("common.ozgartirilgan")}>{formatDate(order.updatedAt)}</DetailRow>
            {order.archivedAt ? (
              <DetailRow label={t("common.arxivlangan")}>{formatDate(order.archivedAt)}</DetailRow>
            ) : null}
          </dl>
          {order.manager.active ? null : (
            <p className="text-xs text-muted-foreground">
              {t("orders.orderOverview.masulMenejerEndiIshlamaydi")}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function dateOrDash(value: string | null): ReactNode {
  return value ? formatDateOnly(value) : <span className="font-normal text-muted-foreground">—</span>;
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}
