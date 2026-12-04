"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArchiveIcon, ArchiveRestoreIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import type { ProjectListItem } from "@/entities/project";
import { PinProjectRowButton } from "@/features/pin-project";
import { hasPermission } from "@/shared/auth";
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
import { IconActionButton as ActionButton } from "@/shared/ui/icon-action-button";
import { Spinner } from "@/shared/ui/spinner";
import { performProjectAction, type ProjectAction } from "../api/project-mutations";
import { getProjectActionError } from "../model/project-error";

export const projectDoneMessages: Record<ProjectAction, string> = {
  archive: "Loyiha arxivlandi",
  restore: "Loyiha arxivdan tiklandi",
  delete: "Loyiha butunlay oʻchirildi",
};

/**
 * Row buttons: pin to the sidebar (active projects), archive / restore (undo from the toast)
 * and permanent delete for archived projects (asks first). Editing happens on the project page.
 */
export function ProjectRowActions({
  project,
  permissions,
}: {
  project: ProjectListItem;
  permissions: readonly string[];
}) {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState<ProjectAction | null>(null);

  const archived = !!project.archivedAt;
  // Projects of an archived client are read-only until the client is restored.
  const clientArchived = !!project.client.archivedAt;
  const canArchive = hasPermission(permissions, "projects.archive");
  const canDelete = hasPermission(permissions, "projects.hard_delete");

  const run = async (action: ProjectAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performProjectAction(queryClient, project.id, action);
      const undo: ProjectAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? "Amal bekor qilindi" : projectDoneMessages[action], {
        description: project.name,
        action:
          !isUndo && undo
            ? { label: "Qaytarish", onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getProjectActionError(error), { description: project.name });
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;
  const locked = clientArchived ? "mijoz arxivda, avval uni tiklang" : null;

  return (
    // Above the row's stretched link, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
      {archived || clientArchived ? null : <PinProjectRowButton projectId={project.id} />}
      {canArchive ? (
        archived ? (
          <ActionButton
            label="Arxivdan tiklash"
            tone="success"
            disabled={busy}
            lockedReason={locked}
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label="Arxivlash"
            tone="warning"
            disabled={busy}
            lockedReason={locked}
            onClick={() => run("archive")}
          >
            {pending === "archive" ? <Spinner /> : <ArchiveIcon />}
          </ActionButton>
        )
      ) : null}

      {canDelete && archived ? (
        <>
          <ActionButton
            label="Butunlay oʻchirish"
            tone="destructive"
            disabled={busy}
            onClick={() => setConfirmDelete(true)}
          >
            {pending === "delete" ? <Spinner /> : <Trash2Icon />}
          </ActionButton>
          <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{project.name} butunlay oʻchirilsinmi?</AlertDialogTitle>
                <AlertDialogDescription>
                  Loyiha va uning menejer tarixi oʻchiriladi. Buni ortga qaytarib boʻlmaydi.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => void run("delete")}>
                  Butunlay oʻchirish
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
