"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArchiveIcon, EllipsisIcon, PencilIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import type { ProjectCard } from "@/entities/project";
import { PinProjectButton } from "@/features/pin-project";
import { hasPermission } from "@/shared/auth";
import { projectsRoute } from "@/shared/config";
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
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Spinner } from "@/shared/ui/spinner";
import { useProjectAction } from "../api/project-mutations";
import { getProjectActionError } from "../model/project-error";
import { ProjectFormDialog } from "./ProjectFormDialog";
import { ProjectManagerDialog } from "./ProjectManagerDialog";
import { projectDoneMessages } from "./ProjectRowActions";

type Confirm = "archive" | "delete";

/**
 * The project page's buttons: pin to the sidebar, edit, and the rest in a menu (change the
 * manager, archive, delete for good). Restoring is in the "arxivda" banner.
 */
export function ProjectHeaderActions({
  project,
  permissions,
}: {
  project: ProjectCard;
  permissions: readonly string[];
}) {
  const router = useRouter();
  const action = useProjectAction(project.id);
  const [editing, setEditing] = useState(false);
  const [changingManager, setChangingManager] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const archived = !!project.archivedAt || !!project.client.archivedAt;
  // Read-only while it or its client is archived.
  const canUpdate = hasPermission(permissions, "projects.update") && !archived;
  const canArchive = hasPermission(permissions, "projects.archive") && !archived;
  // Deleting for good is for a project archived itself.
  const canDelete = hasPermission(permissions, "projects.hard_delete") && !!project.archivedAt;
  const hasMenu = canUpdate || canArchive || canDelete;

  const run = (kind: Confirm) =>
    action.mutate(kind, {
      onSuccess: () => {
        toast.success(projectDoneMessages[kind], { description: project.name });
        if (kind === "delete") router.replace(projectsRoute({ clientId: project.client.id }));
      },
      onError: (error) => toast.error(getProjectActionError(error), { description: project.name }),
    });

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {archived ? null : <PinProjectButton projectId={project.id} />}
      {canUpdate ? (
        <Button variant="outline" onClick={() => setEditing(true)}>
          <PencilIcon data-icon="inline-start" />
          Tahrirlash
        </Button>
      ) : null}
      {hasMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Boshqa amallar">
              {action.isPending ? <Spinner /> : <EllipsisIcon />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            {canUpdate ? (
              <DropdownMenuItem onSelect={() => setChangingManager(true)}>
                <RefreshCwIcon />
                Menejerni almashtirish
              </DropdownMenuItem>
            ) : null}
            {canUpdate && (canArchive || canDelete) ? <DropdownMenuSeparator /> : null}
            {canArchive ? (
              <DropdownMenuItem disabled={action.isPending} onSelect={() => setConfirm("archive")}>
                <ArchiveIcon />
                Arxivlash
              </DropdownMenuItem>
            ) : null}
            {canDelete ? (
              <DropdownMenuItem
                variant="destructive"
                disabled={action.isPending}
                onSelect={() => setConfirm("delete")}
              >
                <Trash2Icon />
                Butunlay oʻchirish
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      {canUpdate ? (
        <>
          <ProjectFormDialog
            mode="edit"
            project={project}
            open={editing}
            onOpenChange={setEditing}
          />
          <ProjectManagerDialog
            kind="project"
            project={project}
            open={changingManager}
            onOpenChange={setChangingManager}
          />
        </>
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
                : "Loyiha roʻyxatdan va yon paneldan yashiriladi, keyin arxivdan tiklash mumkin."}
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
    </div>
  );
}
