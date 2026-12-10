"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArchiveIcon, ArchiveRestoreIcon, CircleAlert, FolderKanban, ShieldX } from "lucide-react";
import { toast } from "sonner";
import { ManagerName } from "@/entities/manager";
import { projectQueries, type ProjectCard } from "@/entities/project";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import {
  clientRoute,
  projectHistoryRoute,
  projectOrdersRoute,
  projectRequestsRoute,
  projectRoute,
  projectsRoute,
  routes,
} from "@/shared/config";
import { formatDate } from "@/shared/lib/format-date";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { BackButton } from "@/shared/ui/back-button";
import { RouteTabs } from "@/shared/ui/route-tabs";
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
import { Spinner } from "@/shared/ui/spinner";
import { useProjectAction } from "../api/project-mutations";
import { ProjectContext } from "../model/project-context";
import { getProjectActionError } from "../model/project-error";
import { ProjectHeaderActions } from "./ProjectHeaderActions";
import { projectDoneMessages } from "./ProjectRowActions";
import { useTranslations } from "next-intl";

/**
 * The project page around its tabs (/projects/[id] layout): the header with the project's
 * essentials and buttons, then a tab per area. Each tab is a route of its own, so a link can
 * open it directly.
 */
export function ProjectWorkspaceLayout({ children }: { children: ReactNode }) {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<ProjectWorkspaceSkeleton />}>
      <ProjectWorkspace>{children}</ProjectWorkspace>
    </Suspense>
  );
}

/** "42" → 42; anything that is not a positive integer → null. */
function parseId(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

function ProjectWorkspace({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const params = useParams<{ id: string }>();
  const id = parseId(params.id);
  const { user } = useSession();
  const card = useQuery({ ...projectQueries.detail(id ?? 0), enabled: id !== null });

  if (id === null) return <NotFound />;
  if (card.isPending) return <ProjectWorkspaceSkeleton />;
  if (card.isError) {
    const status = card.error instanceof ApiError ? card.error.status : null;
    if (status === 404 || status === 400) return <NotFound />;
    if (status === 403) return <NoAccess />;
    return (
      <PlainLayout>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("projects.projectWorkspace.loyihaMalumotlariniYuklabBolmadi")}</AlertTitle>
          <AlertDescription>
            {status
              ? t("shared.errors.server")
              : t("shared.errors.network")}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              variant="outline"
              onClick={() => card.refetch()}
              disabled={card.isFetching}
            >
              {t("common.qaytaUrinish")}
            </Button>
          </AlertAction>
        </Alert>
      </PlainLayout>
    );
  }

  const project = card.data;
  const permissions = user?.permissions ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.projects} />
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">
                {project.name}
              </h1>
              <Badge variant="secondary">{project.status.name}</Badge>
              {project.archivedAt || project.client.archivedAt ? (
                <Badge variant="outline">
                  <ArchiveIcon data-icon="inline-start" />
                  {t("common.arxivda")}
                </Badge>
              ) : null}
            </div>
            <ProjectMeta project={project} />
          </div>
          <ProjectHeaderActions project={project} permissions={permissions} />
        </div>
      </div>

      <ArchivedNotice project={project} permissions={permissions} />

      <div className="flex flex-col gap-6">
        <ProjectTabs projectId={project.id} />
        <ProjectContext.Provider value={project}>{children}</ProjectContext.Provider>
      </div>
    </div>
  );
}

/** Under the title: whose project it is, who is responsible, its id and age. */
function ProjectMeta({ project }: { project: ProjectCard }) {
  const t = useTranslations();
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
      <div className="flex min-w-0 gap-1.5">
        <dt>{t("common.mijoz")}</dt>
        <dd className="min-w-0 font-medium text-foreground">
          <Link
            href={clientRoute(project.client.id)}
            className="underline-offset-4 hover:underline"
          >
            {project.client.name}
          </Link>
          {project.client.parent ? (
            <span className="font-normal text-muted-foreground">
              {" "}{t("common.branchOf", { name: project.client.parent.name })}
            </span>
          ) : null}
        </dd>
      </div>
      <div className="flex min-w-0 gap-1.5">
        <dt>{t("common.menejer")}</dt>
        <dd className="min-w-0 font-medium text-foreground">
          <Link
            href={projectsRoute({ managerId: project.manager.id })}
            className="underline decoration-transparent underline-offset-4 hover:decoration-current"
          >
            <ManagerName manager={project.manager} />
          </Link>
        </dd>
      </div>
      <div className="flex gap-1.5">
        <dt>{t("common.id")}</dt>
        <dd className="font-medium text-foreground tabular-nums">{project.id}</dd>
      </div>
      <div className="flex gap-1.5">
        <dt>{t("common.qoshilgan")}</dt>
        <dd className="font-medium text-foreground tabular-nums">
          {formatDate(project.createdAt)}
        </dd>
      </div>
    </dl>
  );
}

/**
 * One tab per area of the project, each a route. Tasks get theirs when that backend module
 * lands; until then its tab is shown, but inactive.
 */
function ProjectTabs({ projectId }: { projectId: number }) {
  const t = useTranslations();
  // The route below /projects/[id]: null on "Umumiy", "history" on "Tarix".
  const segment = useSelectedLayoutSegment();
  return (
    <RouteTabs
      label={t("projects.projectTabs.loyihaBolimlari")}
      tabs={[
        { label: t("common.umumiy"), href: projectRoute(projectId), active: segment === null },
        { label: t("common.buyurtmalar"), href: projectOrdersRoute(projectId), active: segment === "orders" },
        {
          label: t("common.ozgartirishSorovlari"),
          href: projectRequestsRoute(projectId),
          active: segment === "requests",
        },
        { label: t("projects.projectTabs.vazifalar") },
        { label: t("common.tarix"), href: projectHistoryRoute(projectId), active: segment === "history" },
      ]}
    />
  );
}

type WithPermissions = { project: ProjectCard; permissions: readonly string[] };

/** Why the project is read-only, and the way back. */
function ArchivedNotice({ project, permissions }: WithPermissions) {
  const t = useTranslations();
  if (project.client.archivedAt) {
    return (
      <Alert>
        <ArchiveIcon />
        <AlertTitle>{t("common.mijozArxivda")}</AlertTitle>
        <AlertDescription>
          {t("projects.archivedNotice.loyihaniOzgartirishUchunAvval")}
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" asChild>
            <Link href={clientRoute(project.client.id)}>{t("common.mijozgaOtish")}</Link>
          </Button>
        </AlertAction>
      </Alert>
    );
  }
  if (!project.archivedAt) return null;
  return (
    <Alert>
      <ArchiveIcon />
      <AlertTitle>{t("common.loyihaArxivda")}</AlertTitle>
      <AlertDescription>
        {t("projects.archivedNotice.daArxivlanganOzgartirishUchun", { archivedAt: formatDate(project.archivedAt) })}
      </AlertDescription>
      <AlertAction>
        <RestoreButton project={project} permissions={permissions} />
      </AlertAction>
    </Alert>
  );
}

/** "Tiklash" in the archived-project banner (`projects.archive`). */
function RestoreButton({ project, permissions }: WithPermissions) {
  const t = useTranslations();
  const action = useProjectAction(project.id);
  if (!hasPermission(permissions, "projects.archive")) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={action.isPending}
      // Not `mutate`'s own callbacks: the card it saves hides this button before they would run.
      onClick={() =>
        action.mutateAsync("restore").then(
          () => toast.success(projectDoneMessages(t).restore),
          (error) => toast.error(getProjectActionError(t, error)),
        )
      }
    >
      {action.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <ArchiveRestoreIcon data-icon="inline-start" />
      )}
      {t("common.tiklash")}
    </Button>
  );
}

/** Not-found, no-access and error states: the back button and a "Loyiha" title. */
function PlainLayout({ children }: { children: ReactNode }) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.projects} />
        <h1 className="text-2xl font-semibold tracking-tight">{t("common.loyiha")}</h1>
      </div>
      {children}
    </div>
  );
}

function NotFound() {
  const t = useTranslations();
  return (
    <PlainLayout>
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FolderKanban />
          </EmptyMedia>
          <EmptyTitle>{t("projects.notFound.loyihaTopilmadi")}</EmptyTitle>
          <EmptyDescription>{t("projects.notFound.havolaNotogriYokiLoyiha")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" size="sm" asChild>
            <Link href={routes.projects}>{t("projects.notFound.loyihalarRoyxatiga")}</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </PlainLayout>
  );
}

function NoAccess() {
  const t = useTranslations();
  return (
    <PlainLayout>
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
          <EmptyDescription>{t("projects.noAccess.loyihalarniKorishUchunRuxsatingiz")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </PlainLayout>
  );
}

function ProjectWorkspaceSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-24" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="hidden h-8 w-56 md:block" />
        </div>
      </div>
      <Skeleton className="h-9 w-full max-w-xl" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}
