"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  BanIcon,
  CircleAlert,
  ClipboardListIcon,
  ClockAlertIcon,
  GitPullRequestArrow,
  ShieldX,
  Undo2Icon,
} from "lucide-react";
import { toast } from "sonner";
import {
  RequestStatusBadge,
  isRequestOpen,
  requestQueries,
  type RequestCard,
} from "@/entities/change-request";
import { ManagerName } from "@/entities/manager";
import { OrderStatusBadge } from "@/entities/order";
import { ApiError, NETWORK_ERROR_TEXT, SERVER_ERROR_TEXT, useSession } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import {
  changeRequestHistoryRoute,
  changeRequestRoute,
  clientRoute,
  orderRoute,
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
import { requestDoneMessages, useRequestAction } from "../api/request-mutations";
import { requestAccess } from "../model/request-access";
import { RequestContext } from "../model/request-context";
import { getRequestActionError } from "../model/request-error";
import { RequestHeaderActions } from "./RequestHeaderActions";

/**
 * The request page around its tabs (/change-requests/[id] layout): the header with the
 * request's essentials and the status buttons, then a tab per area, each a route of its own.
 */
export function RequestWorkspaceLayout({ children }: { children: ReactNode }) {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<RequestWorkspaceSkeleton />}>
      <RequestWorkspace>{children}</RequestWorkspace>
    </Suspense>
  );
}

/** "42" → 42; anything that is not a positive integer → null. */
function parseId(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

function RequestWorkspace({ children }: { children: ReactNode }) {
  const params = useParams<{ id: string }>();
  const id = parseId(params.id);
  const segment = useSelectedLayoutSegment();
  const { user } = useSession();
  const card = useQuery({ ...requestQueries.detail(id ?? 0), enabled: id !== null });

  if (id === null) return <NotFound />;
  if (card.isPending) return <RequestWorkspaceSkeleton />;
  if (card.isError) {
    const status = card.error instanceof ApiError ? card.error.status : null;
    // Own-scope users get 404 for requests that aren't theirs.
    if (status === 404 || status === 400) return <NotFound />;
    if (status === 403) return <NoAccess />;
    return (
      <PlainLayout>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Soʻrov maʼlumotlarini yuklab boʻlmadi</AlertTitle>
          <AlertDescription>{status ? SERVER_ERROR_TEXT : NETWORK_ERROR_TEXT}</AlertDescription>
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

  const request = card.data;
  const permissions = user?.permissions ?? [];
  const access = requestAccess(request, permissions, user?.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.changeRequests} />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">
                {request.title}
              </h1>
              <RequestStatusBadge status={request.status} />
              {access.archived ? (
                <Badge variant="outline">
                  <ArchiveIcon data-icon="inline-start" />
                  Arxivda
                </Badge>
              ) : null}
            </div>
            <RequestMeta request={request} permissions={permissions} />
          </div>
          <RequestHeaderActions request={request} permissions={permissions} userId={user?.id} />
        </div>
      </div>

      <ArchivedNotice request={request} canRestore={access.canRestore} />
      <StatusNotice request={request} permissions={permissions} />

      <div className="flex flex-col gap-6">
        <RouteTabs
          label="Soʻrov boʻlimlari"
          tabs={[
            { label: "Umumiy", href: changeRequestRoute(request.id), active: segment === null },
            {
              label: "Tarix",
              href: changeRequestHistoryRoute(request.id),
              active: segment === "history",
            },
          ]}
        />
        <RequestContext.Provider value={request}>{children}</RequestContext.Provider>
      </div>
    </div>
  );
}

type WithPermissions = { request: RequestCard; permissions: readonly string[] };

/** Under the title: which project and client, who is responsible, its id. */
function RequestMeta({ request, permissions }: WithPermissions) {
  const { project, client } = request;
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
      <MetaItem label="Loyiha">
        <MaybeLink href={hasPermission(permissions, "projects.read") && projectRoute(project.id)}>
          {project.name}
        </MaybeLink>
      </MetaItem>
      <MetaItem label="Mijoz">
        <MaybeLink href={hasPermission(permissions, "clients.read") && clientRoute(client.id)}>
          {client.name}
        </MaybeLink>
        {client.parent ? (
          <span className="font-normal text-muted-foreground"> ({client.parent.name} filiali)</span>
        ) : null}
      </MetaItem>
      <MetaItem label="Menejer">
        <ManagerName manager={request.manager} />
      </MetaItem>
      <MetaItem label="ID">
        <span className="tabular-nums">{request.id}</span>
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

/** Plain text for someone who can't open that page. */
function MaybeLink({ href, children }: { href: string | false; children: ReactNode }) {
  if (!href) return children;
  return (
    <Link href={href} className="underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}

/** What the status alone doesn't say: where it went, why it was refused or sent back, how late. */
function StatusNotice({ request, permissions }: WithPermissions) {
  const last = request.history.at(-1);
  if (request.order) {
    return (
      <Alert>
        <ClipboardListIcon />
        <AlertTitle className="flex flex-wrap items-center gap-2">
          {request.order.id}-buyurtmaga aylantirilgan
          <OrderStatusBadge status={request.order.status} />
        </AlertTitle>
        <AlertDescription>
          Ish va toʻlovlar endi buyurtmada yuritiladi, soʻrovni oʻzgartirib boʻlmaydi.
        </AlertDescription>
        {hasScopedPermission(permissions, "orders.read") ? (
          <AlertAction>
            <Button size="sm" variant="outline" asChild>
              <Link href={orderRoute(request.order.id)}>Buyurtmaga oʻtish</Link>
            </Button>
          </AlertAction>
        ) : null}
      </Alert>
    );
  }
  if (request.status === "REJECTED") {
    return (
      <Alert className="border-destructive/30">
        <BanIcon className="text-destructive" />
        <AlertTitle>Soʻrov rad etilgan</AlertTitle>
        {last?.reason ? (
          <AlertDescription className="whitespace-pre-line">{last.reason}</AlertDescription>
        ) : null}
      </Alert>
    );
  }
  // The step before "in progress" was "done": the work came back.
  const sentBack = request.status === "IN_PROGRESS" && request.history.at(-2)?.status === "DONE";
  const late = isRequestOpen(request.status) && !!request.deadline && !!request.daysLate;
  return (
    <>
      {sentBack ? (
        <Alert className="border-warning/40">
          <Undo2Icon className="text-warning" />
          <AlertTitle>Qayta ishlashga qaytarilgan</AlertTitle>
          {last?.reason ? (
            <AlertDescription className="whitespace-pre-line">{last.reason}</AlertDescription>
          ) : null}
        </Alert>
      ) : null}
      {late ? (
        <Alert className="border-destructive/30">
          <ClockAlertIcon className="text-destructive" />
          <AlertTitle>Muddat {request.daysLate} kun oʻtib ketdi</AlertTitle>
          <AlertDescription>Muddat {formatDateOnly(request.deadline!)} edi.</AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}

/** Why the request is read-only, and the way back. */
function ArchivedNotice({ request, canRestore }: { request: RequestCard; canRestore: boolean }) {
  if (request.client.archivedAt || request.project.archivedAt) {
    const client = !!request.client.archivedAt;
    return (
      <Alert>
        <ArchiveIcon />
        <AlertTitle>{client ? "Mijoz arxivda" : "Loyiha arxivda"}</AlertTitle>
        <AlertDescription>
          Soʻrovni oʻzgartirish uchun avval {client ? "mijozni" : "loyihani"} arxivdan tiklang.
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" asChild>
            <Link href={client ? clientRoute(request.client.id) : projectRoute(request.project.id)}>
              {client ? "Mijozga oʻtish" : "Loyihaga oʻtish"}
            </Link>
          </Button>
        </AlertAction>
      </Alert>
    );
  }
  if (!request.archivedAt) return null;
  return (
    <Alert>
      <ArchiveIcon />
      <AlertTitle>Soʻrov arxivda</AlertTitle>
      {request.status === "CONVERTED" ? null : (
        <AlertDescription>Oʻzgartirish uchun avval tiklang.</AlertDescription>
      )}
      {canRestore ? (
        <AlertAction>
          <RestoreButton id={request.id} />
        </AlertAction>
      ) : null}
    </Alert>
  );
}

function RestoreButton({ id }: { id: number }) {
  const action = useRequestAction(id);
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={action.isPending}
      // Not `mutate`'s own callbacks: the card it saves hides this button before they would run.
      onClick={() =>
        action.mutateAsync("restore").then(
          () => toast.success(requestDoneMessages.restore),
          (error) => toast.error(getRequestActionError(error)),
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

/** Not-found, no-access and error states: the back button and a title. */
function PlainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.changeRequests} />
        <h1 className="text-2xl font-semibold tracking-tight">Oʻzgartirish soʻrovi</h1>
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
            <GitPullRequestArrow />
          </EmptyMedia>
          <EmptyTitle>Soʻrov topilmadi</EmptyTitle>
          <EmptyDescription>
            Havola notoʻgʻri, soʻrov butunlay oʻchirilgan yoki u sizga biriktirilmagan.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" size="sm" asChild>
            <Link href={routes.changeRequests}>Soʻrovlar roʻyxatiga</Link>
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
          <EmptyDescription>Oʻzgartirish soʻrovlarini koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </PlainLayout>
  );
}

function RequestWorkspaceSkeleton() {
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
      <Skeleton className="h-9 w-full max-w-xl" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
