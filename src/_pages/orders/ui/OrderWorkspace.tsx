"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CircleAlert,
  ClipboardList,
  ClockAlertIcon,
  ShieldX,
} from "lucide-react";
import { toast } from "sonner";
import { ManagerName } from "@/entities/manager";
import {
  OrderStatusBadge,
  UNDELIVERED_ORDER_STATUSES,
  orderQueries,
  workTypeLabels,
  type OrderCard,
} from "@/entities/order";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import {
  clientRoute,
  orderHistoryRoute,
  orderPaymentsRoute,
  orderRoute,
  orderScheduleRoute,
  orderTeamRoute,
  projectRoute,
  routes,
} from "@/shared/config";
import { formatDateOnly } from "@/shared/lib/format-date";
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
import { Spinner } from "@/shared/ui/spinner";
import { useOrderAction } from "../api/order-mutations";
import { orderAccess } from "../model/order-access";
import { OrderContext } from "../model/order-context";
import { getOrderActionError } from "../model/order-error";
import { OrderHeaderActions } from "./OrderHeaderActions";
import { canSeePayments } from "./OrderPayments";
import { OrderProgress } from "./OrderProgress";
import { orderDoneMessages } from "./OrderRowActions";
import { OrderShareNotice } from "./OrderShare";

/**
 * The order page around its tabs (/orders/[id] layout): the header with the order's
 * essentials and the status buttons, its progress, then a tab per area. Each tab is a route of
 * its own, so a link can open it directly.
 */
export function OrderWorkspaceLayout({ children }: { children: ReactNode }) {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<OrderWorkspaceSkeleton />}>
      <OrderWorkspace>{children}</OrderWorkspace>
    </Suspense>
  );
}

/** "42" → 42; anything that is not a positive integer → null. */
function parseId(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

function OrderWorkspace({ children }: { children: ReactNode }) {
  const params = useParams<{ id: string }>();
  const id = parseId(params.id);
  const { user } = useSession();
  const card = useQuery({ ...orderQueries.detail(id ?? 0), enabled: id !== null });

  if (id === null) return <NotFound />;
  if (card.isPending) return <OrderWorkspaceSkeleton />;
  if (card.isError) {
    const status = card.error instanceof ApiError ? card.error.status : null;
    // Own-scope users get 404 for orders that aren't theirs.
    if (status === 404 || status === 400) return <NotFound />;
    if (status === 403) return <NoAccess />;
    return (
      <PlainLayout>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Buyurtma maʼlumotlarini yuklab boʻlmadi</AlertTitle>
          <AlertDescription>
            {status
              ? "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring."
              : "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring."}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              variant="outline"
              onClick={() => card.refetch()}
              disabled={card.isFetching}
            >
              Qayta urinish
            </Button>
          </AlertAction>
        </Alert>
      </PlainLayout>
    );
  }

  const order = card.data;
  const permissions = user?.permissions ?? [];
  const access = orderAccess(order, permissions);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.orders} />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">
                {order.moduleName}
              </h1>
              <OrderStatusBadge status={order.status} />
              <Badge variant="outline">{workTypeLabels[order.workType]}</Badge>
              {access.archived ? (
                <Badge variant="outline">
                  <ArchiveIcon data-icon="inline-start" />
                  Arxivda
                </Badge>
              ) : null}
            </div>
            <OrderMeta order={order} />
          </div>
          <OrderHeaderActions order={order} permissions={permissions} />
        </div>
      </div>

      <ArchivedNotice order={order} canRestore={access.canRestore} />
      <LateNotice order={order} />
      <OrderShareNotice order={order} permissions={permissions} />
      <OrderProgress order={order} />

      <div className="flex flex-col gap-6">
        <OrderTabs
          orderId={order.id}
          showPayments={canSeePayments(permissions)}
          showSchedule={hasPermission(permissions, "payment_schedule.read")}
        />
        <OrderContext.Provider value={order}>{children}</OrderContext.Provider>
      </div>
    </div>
  );
}

/** Under the title: which project and client, who is responsible, its id. */
function OrderMeta({ order }: { order: OrderCard }) {
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
      <div className="flex min-w-0 gap-1.5">
        <dt>Loyiha</dt>
        <dd className="min-w-0 font-medium text-foreground">
          <Link href={projectRoute(order.project.id)} className="underline-offset-4 hover:underline">
            {order.project.name}
          </Link>
        </dd>
      </div>
      <div className="flex min-w-0 gap-1.5">
        <dt>Mijoz</dt>
        <dd className="min-w-0 font-medium text-foreground">
          <Link href={clientRoute(order.client.id)} className="underline-offset-4 hover:underline">
            {order.client.name}
          </Link>
          {order.client.parent ? (
            <span className="font-normal text-muted-foreground">
              {" "}
              ({order.client.parent.name} filiali)
            </span>
          ) : null}
        </dd>
      </div>
      <div className="flex min-w-0 gap-1.5">
        <dt>Menejer</dt>
        <dd className="min-w-0 font-medium text-foreground">
          <ManagerName manager={order.manager} />
        </dd>
      </div>
      <div className="flex gap-1.5">
        <dt>ID</dt>
        <dd className="font-medium text-foreground tabular-nums">{order.id}</dd>
      </div>
    </dl>
  );
}

/**
 * One tab per area of the order. Deliveries and files get their routes when those backend
 * modules land (handoff §13); until then their tabs are shown, but inactive.
 */
function OrderTabs({
  orderId,
  showPayments,
  showSchedule,
}: {
  orderId: number;
  showPayments: boolean;
  showSchedule: boolean;
}) {
  // The route below /orders/[id]: null on "Umumiy", "team" on "Jamoa", "history" on "Tarix".
  const segment = useSelectedLayoutSegment();
  return (
    <RouteTabs
      label="Buyurtma boʻlimlari"
      tabs={[
        { label: "Umumiy", href: orderRoute(orderId), active: segment === null },
        { label: "Jamoa", href: orderTeamRoute(orderId), active: segment === "team" },
        // Developers see neither amounts nor payments.
        ...(showPayments
          ? [
              {
                label: "Toʻlovlar",
                href: orderPaymentsRoute(orderId),
                active: segment === "payments",
              },
            ]
          : []),
        ...(showSchedule
          ? [
              {
                label: "Toʻlov jadvali",
                href: orderScheduleRoute(orderId),
                active: segment === "schedule",
              },
            ]
          : []),
        { label: "Topshirishlar" },
        { label: "Fayllar" },
        { label: "Tarix", href: orderHistoryRoute(orderId), active: segment === "history" },
      ]}
    />
  );
}

/** A deadline that passed while the work isn't delivered yet. */
function LateNotice({ order }: { order: OrderCard }) {
  if (!order.deadline || !order.daysLate || !UNDELIVERED_ORDER_STATUSES.includes(order.status)) {
    return null;
  }
  return (
    <Alert className="border-destructive/30">
      <ClockAlertIcon className="text-destructive" />
      <AlertTitle>Muddat {order.daysLate} kun oʻtib ketdi</AlertTitle>
      <AlertDescription>
        Muddat {formatDateOnly(order.deadline)} edi. Yangi muddat kelishilgan boʻlsa, buyurtmani
        tahrirlang.
      </AlertDescription>
    </Alert>
  );
}

/** Why the order is read-only, and the way back. */
function ArchivedNotice({ order, canRestore }: { order: OrderCard; canRestore: boolean }) {
  if (order.client.archivedAt || order.project.archivedAt) {
    const client = !!order.client.archivedAt;
    return (
      <Alert>
        <ArchiveIcon />
        <AlertTitle>{client ? "Mijoz arxivda" : "Loyiha arxivda"}</AlertTitle>
        <AlertDescription>
          Buyurtmani oʻzgartirish uchun avval {client ? "mijozni" : "loyihani"} arxivdan tiklang.
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" asChild>
            <Link href={client ? clientRoute(order.client.id) : projectRoute(order.project.id)}>
              {client ? "Mijozga oʻtish" : "Loyihaga oʻtish"}
            </Link>
          </Button>
        </AlertAction>
      </Alert>
    );
  }
  if (!order.archivedAt) return null;
  return (
    <Alert>
      <ArchiveIcon />
      <AlertTitle>Buyurtma arxivda</AlertTitle>
      <AlertDescription>
        Arxivlangan. Oʻzgartirish uchun avval tiklang.
      </AlertDescription>
      {canRestore ? (
        <AlertAction>
          <RestoreButton order={order} />
        </AlertAction>
      ) : null}
    </Alert>
  );
}

/** "Tiklash" in the archived-order banner (`orders.archive`). */
function RestoreButton({ order }: { order: OrderCard }) {
  const action = useOrderAction(order.id);
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={action.isPending}
      // Not `mutate`'s own callbacks: the card it saves hides this button before they would run.
      onClick={() =>
        action.mutateAsync("restore").then(
          () => toast.success(orderDoneMessages.restore),
          (error) => toast.error(getOrderActionError(error)),
        )
      }
    >
      {action.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <ArchiveRestoreIcon data-icon="inline-start" />
      )}
      Tiklash
    </Button>
  );
}

/** Not-found, no-access and error states: the back button and a "Buyurtma" title. */
function PlainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.orders} />
        <h1 className="text-2xl font-semibold tracking-tight">Buyurtma</h1>
      </div>
      {children}
    </div>
  );
}

function NotFound() {
  return (
    <PlainLayout>
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardList />
          </EmptyMedia>
          <EmptyTitle>Buyurtma topilmadi</EmptyTitle>
          <EmptyDescription>
            Havola notoʻgʻri, buyurtma butunlay oʻchirilgan yoki u sizga biriktirilmagan.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" size="sm" asChild>
            <Link href={routes.orders}>Buyurtmalar roʻyxatiga</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </PlainLayout>
  );
}

function NoAccess() {
  return (
    <PlainLayout>
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
          <EmptyDescription>Buyurtmalarni koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </PlainLayout>
  );
}

function OrderWorkspaceSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-24" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="hidden h-8 w-64 md:block" />
        </div>
      </div>
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-9 w-full max-w-xl" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
