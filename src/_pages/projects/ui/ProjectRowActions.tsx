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
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

export const projectDoneMessages = (t: Translator): Record<ProjectAction, string> => ({
  archive: t("projects.projectRowActions.archive"),
  restore: t("projects.projectRowActions.restore"),
  delete: t("projects.projectRowActions.delete"),
});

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
  const t = useTranslations();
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
      toast.success(isUndo ? t("common.amalBekorQilindi") : projectDoneMessages(t)[action], {
        action:
          !isUndo && undo
            ? { label: t("common.qaytarish"), onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getProjectActionError(t, error));
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;
  const locked = clientArchived ? t("projects.projectRowActions.mijozArxivdaAvvalUni") : null;

  return (
    // Above the row's stretched link, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
      {archived || clientArchived ? null : <PinProjectRowButton projectId={project.id} />}
      {canArchive ? (
        archived ? (
          <ActionButton
            label={t("common.arxivdanTiklash")}
            tone="success"
            disabled={busy}
            lockedReason={locked}
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label={t("common.arxivlash")}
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
            label={t("common.butunlayOchirish")}
            tone="destructive"
            disabled={busy}
            onClick={() => setConfirmDelete(true)}
          >
            {pending === "delete" ? <Spinner /> : <Trash2Icon />}
          </ActionButton>
          <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("common.deleteForever", { name: project.name })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("projects.projectRowActions.loyihaVaUningMenejer")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.bekorQilish")}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => void run("delete")}>
                  {t("common.butunlayOchirish")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
