"use client";

import { Suspense, useEffect, useRef, type ReactNode } from "react";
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
  projectRoute,
  projectsRoute,
  routes,
} from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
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
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { useProjectAction } from "../api/project-mutations";
import { ProjectContext } from "../model/project-context";
import { getProjectActionError } from "../model/project-error";
import { ProjectHeaderActions } from "./ProjectHeaderActions";
import { projectDoneMessages } from "./ProjectRowActions";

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
          <AlertTitle>Loyiha maʼlumotlarini yuklab boʻlmadi</AlertTitle>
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
                  Arxivda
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
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
      <div className="flex min-w-0 gap-1.5">
        <dt>Mijoz</dt>
        <dd className="min-w-0 font-medium text-foreground">
          <Link
            href={clientRoute(project.client.id)}
            className="underline-offset-4 hover:underline"
          >
            {project.client.name}
          </Link>
          {project.client.parent ? (
            <span className="font-normal text-muted-foreground">
              {" "}
              ({project.client.parent.name} filiali)
            </span>
          ) : null}
        </dd>
      </div>
      <div className="flex min-w-0 gap-1.5">
        <dt>Menejer</dt>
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
        <dt>ID</dt>
        <dd className="font-medium text-foreground tabular-nums">{project.id}</dd>
      </div>
      <div className="flex gap-1.5">
        <dt>Qoʻshilgan</dt>
        <dd className="font-medium text-foreground tabular-nums">
          {formatDate(project.createdAt)}
        </dd>
      </div>
    </dl>
  );
}

type Tab = { label: string; segment: string | null; href?: string };

/**
 * One tab per area of the project. Orders, change requests and tasks get their routes when
 * those backend modules land (handoff §10); until then their tabs are shown, but inactive.
 */
function ProjectTabs({ projectId }: { projectId: number }) {
  // The route below /projects/[id]: null on "Umumiy", "history" on "Tarix".
  const segment = useSelectedLayoutSegment();
  // On a narrow screen the tabs scroll sideways: keep the current one in view.
  const activeRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [segment]);
  const tabs: Tab[] = [
    { label: "Umumiy", segment: null, href: projectRoute(projectId) },
    { label: "Buyurtmalar", segment: "orders" },
    { label: "Oʻzgartirish soʻrovlari", segment: "change-requests" },
    { label: "Vazifalar", segment: "tasks" },
    { label: "Tarix", segment: "history", href: projectHistoryRoute(projectId) },
  ];

  return (
    <nav aria-label="Loyiha boʻlimlari" className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1 border-b">
        {tabs.map((tab) => {
          const base =
            "-mb-px flex h-9 items-center gap-1.5 border-b-2 px-3 text-sm font-medium whitespace-nowrap";
          if (!tab.href) {
            return (
              <li key={tab.label}>
                <span
                  aria-disabled
                  title="Bu boʻlim tez orada qoʻshiladi"
                  className={cn(base, "cursor-default border-transparent text-muted-foreground/70")}
                >
                  {tab.label}
                  <Badge variant="outline" className="h-4 px-1.5 text-[0.65rem] font-normal">
                    tez orada
                  </Badge>
                </span>
              </li>
            );
          }
          const active = segment === tab.segment;
          return (
            <li key={tab.label}>
              <Link
                href={tab.href}
                ref={active ? activeRef : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  base,
                  "rounded-t-md transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                  active
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type WithPermissions = { project: ProjectCard; permissions: readonly string[] };

/** Why the project is read-only, and the way back. */
function ArchivedNotice({ project, permissions }: WithPermissions) {
  if (project.client.archivedAt) {
    return (
      <Alert>
        <ArchiveIcon />
        <AlertTitle>Mijoz arxivda</AlertTitle>
        <AlertDescription>
          Loyihani oʻzgartirish uchun avval mijozni arxivdan tiklang: uning loyihalari ham u bilan
          qaytadi.
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" asChild>
            <Link href={clientRoute(project.client.id)}>Mijozga oʻtish</Link>
          </Button>
        </AlertAction>
      </Alert>
    );
  }
  if (!project.archivedAt) return null;
  return (
    <Alert>
      <ArchiveIcon />
      <AlertTitle>Loyiha arxivda</AlertTitle>
      <AlertDescription>
        {formatDate(project.archivedAt)} da arxivlangan. Oʻzgartirish uchun avval tiklang.
      </AlertDescription>
      <AlertAction>
        <RestoreButton project={project} permissions={permissions} />
      </AlertAction>
    </Alert>
  );
}

/** "Tiklash" in the archived-project banner (`projects.archive`). */
function RestoreButton({ project, permissions }: WithPermissions) {
  const action = useProjectAction(project.id);
  if (!hasPermission(permissions, "projects.archive")) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={action.isPending}
      onClick={() =>
        action.mutate("restore", {
          onSuccess: () =>
            toast.success(projectDoneMessages.restore, { description: project.name }),
          onError: (error) =>
            toast.error(getProjectActionError(error), { description: project.name }),
        })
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

/** Not-found, no-access and error states: the back button and a "Loyiha" title. */
function PlainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.projects} />
        <h1 className="text-2xl font-semibold tracking-tight">Loyiha</h1>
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
            <FolderKanban />
          </EmptyMedia>
          <EmptyTitle>Loyiha topilmadi</EmptyTitle>
          <EmptyDescription>Havola notoʻgʻri yoki loyiha butunlay oʻchirilgan.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" size="sm" asChild>
            <Link href={routes.projects}>Loyihalar roʻyxatiga</Link>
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
          <EmptyDescription>Loyihalarni koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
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
