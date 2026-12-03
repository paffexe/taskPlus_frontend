"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CircleAlert,
  FolderKanban,
  PencilIcon,
  RefreshCwIcon,
  ShieldX,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { ManagerHistoryCard, ManagerName } from "@/entities/manager";
import { projectQueries, type ProjectCard as ProjectCardDto } from "@/entities/project";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { clientRoute, projectsRoute, routes } from "@/shared/config";
import { formatDate } from "@/shared/lib/format-date";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/empty";
import { Separator } from "@/shared/ui/separator";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { useProjectAction, type ProjectAction } from "../api/project-mutations";
import { getProjectActionError } from "../model/project-error";
import { ProjectFormDialog } from "./ProjectFormDialog";
import { ProjectManagerDialog } from "./ProjectManagerDialog";
import { projectDoneMessages } from "./ProjectRowActions";

/** "42" → 42; anything that is not a positive integer → null. */
function parseId(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function ProjectCard() {
  const params = useParams<{ id: string }>();
  const id = parseId(params.id);
  const { user } = useSession();
  const card = useQuery({ ...projectQueries.detail(id ?? 0), enabled: id !== null });

  if (id === null) return <NotFound />;
  if (card.isPending) return <ProjectCardSkeleton />;
  if (card.isError) {
    const status = card.error instanceof ApiError ? card.error.status : null;
    if (status === 404 || status === 400) return <NotFound />;
    if (status === 403) return <NoAccess />;
    return (
      <CardLayout title="Loyiha">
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
      </CardLayout>
    );
  }

  const project = card.data;
  const permissions = user?.permissions ?? [];
  const clientArchived = !!project.client.archivedAt;

  return (
    <CardLayout
      title={project.name}
      description={
        <>
          <Link
            href={clientRoute(project.client.id)}
            className="text-foreground underline-offset-4 hover:underline"
          >
            {project.client.name}
          </Link>
          {project.client.parent ? ` (${project.client.parent.name} filiali)` : null} loyihasi
        </>
      }
    >
      {clientArchived ? (
        <Alert>
          <ArchiveIcon />
          <AlertTitle>Mijoz arxivda</AlertTitle>
          <AlertDescription>
            Loyihani oʻzgartirish uchun avval mijozni arxivdan tiklang: uning loyihalari ham u
            bilan qaytadi.
          </AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" asChild>
              <Link href={clientRoute(project.client.id)}>Mijozga oʻtish</Link>
            </Button>
          </AlertAction>
        </Alert>
      ) : project.archivedAt ? (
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
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6">
          <ProjectSummary project={project} permissions={permissions} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Tavsif</CardTitle>
              <CardDescription>Loyiha nima va kim uchun</CardDescription>
            </CardHeader>
            <CardContent>
              {project.description ? (
                <p className="text-sm whitespace-pre-line">{project.description}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Tavsif yozilmagan.</p>
              )}
            </CardContent>
          </Card>
          <ManagerHistoryCard
            queryKey={projectQueries.detail(project.id).queryKey}
            path={`/projects/${project.id}`}
          />
          <p className="rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
            Buyurtmalar va oʻzgartirish soʻrovlari buyurtmalar moduli bilan loyihaga bogʻlanadi.
          </p>
        </div>
      </div>
    </CardLayout>
  );
}

type SummaryProps = { project: ProjectCardDto; permissions: readonly string[] };

/** The project at a glance: client, manager, status, dates, and the buttons. */
function ProjectSummary({ project, permissions }: SummaryProps) {
  const [changingManager, setChangingManager] = useState(false);
  // Read-only while it or its client is archived.
  const editable = !project.archivedAt && !project.client.archivedAt;
  const canUpdate = hasPermission(permissions, "projects.update") && editable;

  return (
    <Card>
      <CardHeader className="flex flex-col items-center gap-3 text-center">
        <span
          aria-hidden
          className="flex size-18 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
        >
          <FolderKanban className="size-8" />
        </span>
        <div className="text-lg font-semibold">{project.name}</div>
        <div className="flex flex-wrap justify-center gap-2">
          <Badge variant="secondary">{project.status.name}</Badge>
          {project.archivedAt || project.client.archivedAt ? (
            <Badge variant="secondary">
              <ArchiveIcon data-icon="inline-start" />
              Arxivda
            </Badge>
          ) : null}
        </div>
      </CardHeader>
      <Separator />
      <CardContent>
        <dl className="flex flex-col gap-3 text-sm">
          <DetailRow label="Loyiha ID">{project.id}</DetailRow>
          <DetailRow label="Mijoz">
            <Link
              href={clientRoute(project.client.id)}
              className="underline-offset-4 hover:underline"
            >
              {project.client.name}
            </Link>
          </DetailRow>
          {project.client.parent ? (
            <DetailRow label="Bosh kompaniya">
              <Link
                href={clientRoute(project.client.parent.id)}
                className="underline-offset-4 hover:underline"
              >
                {project.client.parent.name}
              </Link>
            </DetailRow>
          ) : null}
          <DetailRow label="Qoʻshilgan">{formatDate(project.createdAt)}</DetailRow>
          <DetailRow label="Oʻzgartirilgan">{formatDate(project.updatedAt)}</DetailRow>
          {project.archivedAt ? (
            <DetailRow label="Arxivlangan">{formatDate(project.archivedAt)}</DetailRow>
          ) : null}
        </dl>
      </CardContent>
      <Separator />
      <CardContent className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="font-medium">Masʼul menejer</div>
          {canUpdate ? (
            <Button variant="ghost" size="xs" onClick={() => setChangingManager(true)}>
              <RefreshCwIcon data-icon="inline-start" />
              Almashtirish
            </Button>
          ) : null}
        </div>
        <Link
          href={projectsRoute({ managerId: project.manager.id })}
          className="w-fit underline decoration-transparent underline-offset-4 hover:decoration-current"
        >
          <ManagerName manager={project.manager} />
        </Link>
        {project.manager.active ? null : (
          <p className="text-xs text-muted-foreground">
            Bu xodim endi ishlamaydi. Loyihaga yangi menejer tayinlang.
          </p>
        )}
        {canUpdate ? (
          <ProjectManagerDialog
            kind="project"
            project={project}
            open={changingManager}
            onOpenChange={setChangingManager}
          />
        ) : null}
      </CardContent>
      <SummaryActions project={project} permissions={permissions} />
    </Card>
  );
}

function SummaryActions({ project, permissions }: SummaryProps) {
  const router = useRouter();
  const action = useProjectAction(project.id);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<ProjectAction | null>(null);
  const clientArchived = !!project.client.archivedAt;
  const archived = !!project.archivedAt;
  const canUpdate = hasPermission(permissions, "projects.update") && !archived && !clientArchived;
  const canArchive = hasPermission(permissions, "projects.archive") && !archived && !clientArchived;
  const canDelete = hasPermission(permissions, "projects.hard_delete") && archived;
  if (!canUpdate && !canArchive && !canDelete) return null;

  const run = (kind: ProjectAction) =>
    action.mutate(kind, {
      onSuccess: () => {
        toast.success(projectDoneMessages[kind], { description: project.name });
        if (kind === "delete") router.replace(projectsRoute({ clientId: project.client.id }));
      },
      onError: (error) => toast.error(getProjectActionError(error), { description: project.name }),
    });
  const pending = action.isPending ? action.variables : null;

  return (
    <CardFooter className="flex-wrap gap-2">
      {canUpdate ? (
        <>
          <Button variant="outline" className="flex-1" onClick={() => setEditing(true)}>
            <PencilIcon data-icon="inline-start" />
            Tahrirlash
          </Button>
          <ProjectFormDialog mode="edit" project={project} open={editing} onOpenChange={setEditing} />
        </>
      ) : null}
      {canArchive ? (
        <Button
          variant="outline"
          className="flex-1"
          disabled={action.isPending}
          onClick={() => setConfirm("archive")}
        >
          {pending === "archive" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <ArchiveIcon data-icon="inline-start" />
          )}
          Arxivlash
        </Button>
      ) : null}
      {canDelete ? (
        <Button
          variant="destructive"
          className="flex-1"
          disabled={action.isPending}
          onClick={() => setConfirm("delete")}
        >
          {pending === "delete" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <Trash2Icon data-icon="inline-start" />
          )}
          Butunlay oʻchirish
        </Button>
      ) : null}
      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "delete"
                ? `${project.name} butunlay oʻchirilsinmi?`
                : `${project.name} arxivlansinmi?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "delete"
                ? "Loyiha va uning menejer tarixi oʻchiriladi. Buni ortga qaytarib boʻlmaydi."
                : "Loyiha roʻyxatdan yashiriladi, keyin arxivdan tiklash mumkin."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              variant={confirm === "delete" ? "destructive" : "default"}
              onClick={() => confirm && run(confirm)}
            >
              {confirm === "delete" ? "Butunlay oʻchirish" : "Arxivlash"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CardFooter>
  );
}

/** "Tiklash" in the archived-project banner (`projects.archive`). */
function RestoreButton({ project, permissions }: SummaryProps) {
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

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}

function CardLayout({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.projects} />
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      {children}
    </div>
  );
}

function NotFound() {
  return (
    <CardLayout title="Loyiha">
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
    </CardLayout>
  );
}

function NoAccess() {
  return (
    <CardLayout title="Loyiha">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
          <EmptyDescription>Loyihalarni koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </CardLayout>
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Skeleton className="h-96 rounded-xl" />
        <div className="flex flex-col gap-6">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
