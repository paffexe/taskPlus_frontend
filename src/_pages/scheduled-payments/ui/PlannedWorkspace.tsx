"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArchiveIcon, BanIcon, CalendarClockIcon, CircleAlert, ClockAlertIcon, ShieldX } from "lucide-react";
import { ManagerName } from "@/entities/manager";
import { orderQueries } from "@/entities/order";
import {
  ScheduleStatusBadge,
  afterAcceptanceText,
  plannedTitle,
  scheduleQueries,
  type PlannedCard,
} from "@/entities/scheduled-payment";
import { PlannedActions, plannedAccess } from "@/features/manage-scheduled-payment";
import { ApiError, useSession, ERROR_KEYS } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import {
  clientRoute,
  orderRoute,
  orderScheduleRoute,
  projectRoute,
  scheduledPaymentHistoryRoute,
  scheduledPaymentRoute,
  transactionsRoutes,
} from "@/shared/config";
import { formatDateOnly, formatDateTime } from "@/shared/lib/format-date";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { BackButton } from "@/shared/ui/back-button";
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
import { RouteTabs } from "@/shared/ui/route-tabs";
import { Skeleton } from "@/shared/ui/skeleton";
import { PlannedContext } from "../model/planned-context";
import { useTranslations } from "next-intl";

/**
 * A planned payment's page around its tabs (/transactions/schedule/[id] layout): the header
 * with its essentials and actions, then "Umumiy" and "Muddat tarixi", each a route of its own.
 */
export function PlannedWorkspaceLayout({ children }: { children: ReactNode }) {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<PlannedWorkspaceSkeleton />}>
      <PlannedWorkspace>{children}</PlannedWorkspace>
    </Suspense>
  );
}

/** "42" → 42; anything that is not a positive integer → null. */
function parseId(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

function PlannedWorkspace({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const params = useParams<{ id: string }>();
  const id = parseId(params.id);
  const segment = useSelectedLayoutSegment();
  const router = useRouter();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  const card = useQuery({ ...scheduleQueries.detail(id ?? 0), enabled: id !== null });
  const access = card.data ? plannedAccess(t, card.data, permissions) : null;
  // The order's agreement date is the earliest due date: checked before moving it.
  const order = useQuery({
    ...orderQueries.detail(card.data?.order.id ?? 0),
    enabled: !!access?.canMoveDue && hasScopedPermission(permissions, "orders.read"),
    retry: false,
  });

  if (id === null) return <NotFound />;
  if (card.isPending) return <PlannedWorkspaceSkeleton />;
  if (card.isError) {
    const status = card.error instanceof ApiError ? card.error.status : null;
    if (status === 404 || status === 400) return <NotFound />;
    if (status === 403) return <NoAccess />;
    return (
      <div className="flex flex-col gap-4">
        <BackButton fallbackHref={transactionsRoutes.schedule} />
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("scheduledPayments.plannedWorkspace.rejadagiTolovniYuklabBolmadi")}</AlertTitle>
          <AlertDescription>{status ? t(ERROR_KEYS.server) : t(ERROR_KEYS.network)}</AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={() => card.refetch()} disabled={card.isFetching}>
              {t("common.qaytaUrinish")}
            </Button>
          </AlertAction>
        </Alert>
      </div>
    );
  }

  const planned = card.data;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={transactionsRoutes.schedule} />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">
                {plannedTitle(t, planned)}
              </h1>
              <ScheduleStatusBadge status={planned.status} />
              {planned.archivedAt ? (
                <Badge variant="outline">
                  <ArchiveIcon data-icon="inline-start" />
                  {t("common.arxivda")}
                </Badge>
              ) : null}
            </div>
            <PlannedMeta planned={planned} permissions={permissions} />
          </div>
          <PlannedActions
            item={planned}
            permissions={permissions}
            agreedAt={order.data?.agreedAt}
            variant="header"
            onDeleted={() => router.replace(transactionsRoutes.schedule)}
          />
        </div>
      </div>

      <Notices planned={planned} permissions={permissions} />

      <div className="flex flex-col gap-6">
        <RouteTabs
          label={t("scheduledPayments.plannedWorkspace.rejadagiTolovBolimlari")}
          tabs={[
            { label: t("common.umumiy"), href: scheduledPaymentRoute(planned.id), active: segment === null },
            {
              label: t("common.muddatTarixi"),
              href: scheduledPaymentHistoryRoute(planned.id),
              active: segment === "history",
            },
          ]}
        />
        <PlannedContext.Provider value={planned}>{children}</PlannedContext.Provider>
      </div>
    </div>
  );
}

type WithPermissions = { planned: PlannedCard; permissions: readonly string[] };

/** Under the title: which order, project and client, who is responsible, its id. */
function PlannedMeta({ planned, permissions }: WithPermissions) {
  const t = useTranslations();
  const { order, project, client } = planned;
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
      <MetaItem label={t("common.buyurtma")}>
        <MaybeLink href={hasScopedPermission(permissions, "orders.read") && orderRoute(order.id)}>
          {order.moduleName}
        </MaybeLink>
      </MetaItem>
      <MetaItem label={t("common.loyiha")}>
        <MaybeLink href={hasPermission(permissions, "projects.read") && projectRoute(project.id)}>
          {project.name}
        </MaybeLink>
      </MetaItem>
      <MetaItem label={t("common.mijoz")}>
        <MaybeLink href={hasPermission(permissions, "clients.read") && clientRoute(client.id)}>
          {client.name}
        </MaybeLink>
      </MetaItem>
      <MetaItem label={t("common.menejer")}>
        <ManagerName manager={planned.manager} />
      </MetaItem>
      <MetaItem label={t("common.id")}>
        <span className="tabular-nums">{planned.id}</span>
      </MetaItem>
    </dl>
  );
}

function MetaItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 gap-1.5">
      <dt>{label}</dt>
      <dd className="min-w-0 font-medium text-foreground">{children}</dd>
    </div>
  );
}

function MaybeLink({ href, children }: { href: string | false; children: ReactNode }) {
  if (!href) return children;
  return (
    <Link href={href} className="underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}

/** What the status alone doesn't say: archived, cancelled and why, how late, what it waits for. */
function Notices({ planned, permissions }: WithPermissions) {
  const t = useTranslations();
  const parent = planned.client.archivedAt
    ? t("common.mijozArxivda")
    : planned.project.archivedAt
      ? t("common.loyihaArxivda")
      : planned.order.archivedAt
        ? t("common.buyurtmaArxivda")
        : null;
  const seesOrder = hasScopedPermission(permissions, "orders.read");
  return (
    <>
      {parent ? (
        <Alert>
          <ArchiveIcon />
          <AlertTitle>{parent}</AlertTitle>
          <AlertDescription>{t("scheduledPayments.notices.ozgartirishUchunAvvalUni")}</AlertDescription>
        </Alert>
      ) : planned.archivedAt ? (
        <Alert>
          <ArchiveIcon />
          <AlertTitle>{t("scheduledPayments.notices.rejadagiTolovArxivda")}</AlertTitle>
          <AlertDescription>
            {t("scheduledPayments.notices.ungaBoglanganTolovlarBuyurtmada")}
          </AlertDescription>
        </Alert>
      ) : null}
      {planned.cancelledAt ? (
        <Alert className="border-destructive/30">
          <BanIcon className="text-destructive" />
          <AlertTitle>{t("scheduledPayments.notices.qoldaBekorQilingan")}</AlertTitle>
          <AlertDescription>
            {planned.cancelReason ? (
              <span className="block whitespace-pre-line">{planned.cancelReason}</span>
            ) : null}
            <span className="block text-xs tabular-nums">
              {formatDateTime(planned.cancelledAt)}, {planned.cancelledBy?.fullName ?? t("common.ochirilganXodim")}
            </span>
          </AlertDescription>
        </Alert>
      ) : planned.status === "CANCELLED" ? (
        <Alert>
          <BanIcon />
          <AlertTitle>{t("scheduledPayments.notices.buyurtmaBekorQilingan")}</AlertTitle>
          <AlertDescription>
            {t("scheduledPayments.notices.shuSababliBuTolov")}
          </AlertDescription>
          {seesOrder ? (
            <AlertAction>
              <Button size="sm" variant="outline" asChild>
                <Link href={orderRoute(planned.order.id)}>{t("scheduledPayments.notices.buyurtmagaOtish")}</Link>
              </Button>
            </AlertAction>
          ) : null}
        </Alert>
      ) : null}
      {planned.status === "OVERDUE" && planned.dueOn ? (
        <Alert className="border-destructive/30">
          <ClockAlertIcon className="text-destructive" />
          <AlertTitle>{t("scheduledPayments.notices.muddatKunOtibKetdi", { daysLate: planned.daysLate ?? 0 })}</AlertTitle>
          <AlertDescription className="tabular-nums">
            {t("scheduledPayments.notices.gachaTolanishiKerakEdi", { dueOn: formatDateOnly(planned.dueOn) })}
          </AlertDescription>
        </Alert>
      ) : null}
      {planned.status === "AWAITING_ACCEPTANCE" && planned.due.kind === "AFTER_ACCEPTANCE" ? (
        <Alert>
          <CalendarClockIcon />
          <AlertTitle>{t("scheduledPayments.notices.buyurtmaQabulQilinishiniKutmoqda")}</AlertTitle>
          <AlertDescription>
            {t("scheduledPayments.notices.mijozIshniQabulQilganda", { value: afterAcceptanceText(t, planned.due.afterAcceptanceDays) })}
          </AlertDescription>
          {seesOrder ? (
            <AlertAction>
              <Button size="sm" variant="outline" asChild>
                <Link href={orderScheduleRoute(planned.order.id)}>{t("scheduledPayments.notices.buyurtmaJadvali")}</Link>
              </Button>
            </AlertAction>
          ) : null}
        </Alert>
      ) : null}
    </>
  );
}

function NotFound() {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-4">
      <BackButton fallbackHref={transactionsRoutes.schedule} />
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarClockIcon />
          </EmptyMedia>
          <EmptyTitle>{t("scheduledPayments.notFound.rejadagiTolovTopilmadi")}</EmptyTitle>
          <EmptyDescription>
            {t("scheduledPayments.notFound.ehtimolUOchirilganYoki")}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" asChild>
            <Link href={transactionsRoutes.schedule}>{t("scheduledPayments.notFound.tolovJadvaliga")}</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  );
}

function NoAccess() {
  const t = useTranslations();
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldX />
        </EmptyMedia>
        <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
        <EmptyDescription>{t("scheduledPayments.noAccess.tolovJadvaliniKorishUchun")}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function PlannedWorkspaceSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-48 w-full max-w-3xl rounded-xl" />
    </div>
  );
}
