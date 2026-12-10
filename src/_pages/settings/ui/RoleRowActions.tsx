"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArchiveIcon, ArchiveRestoreIcon, EyeIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import type { RoleDto } from "@/shared/api";
import { getRoleLabel, hasPermission } from "@/shared/auth";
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
import { IconActionButton } from "@/shared/ui/icon-action-button";
import { Spinner } from "@/shared/ui/spinner";
import { performRoleAction, undoRoleAction, type RoleAction } from "../api/roles";
import { getRoleActionError } from "../model/role-error";
import { roleArchiveLockReason, type RoleActor } from "../model/role-rules";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const doneMessages = (t: Translator): Record<RoleAction, string> => ({
  archive: t("settings.roleRowActions.archive"),
  restore: t("settings.roleRowActions.restore"),
  delete: t("settings.roleRowActions.delete"),
});

type RoleRowActionsProps = {
  role: RoleDto;
  actor: RoleActor;
  permissions: readonly string[];
  onOpen: () => void;
};

/**
 * Row buttons: open (edit or view), archive / restore with undo in the toast, and delete for
 * good (archived roles only, after a confirmation).
 */
export function RoleRowActions({ role, actor, permissions, onOpen }: RoleRowActionsProps) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<RoleAction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const archived = !!role.archivedAt;
  const label = getRoleLabel(t, role.key, role.name);
  const canUpdate = hasPermission(permissions, "roles.update") && !archived;
  const canArchive = hasPermission(permissions, "roles.archive") && !role.isSystem;
  const canDelete = hasPermission(permissions, "roles.hard_delete") && !role.isSystem && archived;

  // Runs outside the row's lifetime: the row moves to the other tab, the toast must still show.
  const run = async (action: RoleAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performRoleAction(queryClient, role.id, action);
      const undo = undoRoleAction[action];
      toast.success(isUndo ? t("common.amalBekorQilindi") : doneMessages(t)[action], {
        action:
          !isUndo && undo
            ? {
                label: t("common.qaytarish"),
                onClick: () => void run(undo, { isUndo: true }),
              }
            : undefined,
      });
    } catch (error) {
      toast.error(getRoleActionError(t, error));
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;

  return (
    <div className="flex items-center justify-end gap-0.5">
      <IconActionButton
        label={canUpdate ? t("common.tahrirlash") : t("common.korish")}
        tone="info"
        disabled={busy}
        onClick={onOpen}
      >
        {canUpdate ? <PencilIcon /> : <EyeIcon />}
      </IconActionButton>

      {canArchive ? (
        archived ? (
          <IconActionButton
            label={t("common.arxivdanTiklash")}
            tone="success"
            disabled={busy}
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </IconActionButton>
        ) : (
          <IconActionButton
            label={t("common.arxivlash")}
            tone="warning"
            disabled={busy}
            lockedReason={roleArchiveLockReason(t, actor, role)}
            onClick={() => run("archive")}
          >
            {pending === "archive" ? <Spinner /> : <ArchiveIcon />}
          </IconActionButton>
        )
      ) : null}

      {canDelete ? (
        <>
          <IconActionButton
            label={t("common.butunlayOchirish")}
            tone="destructive"
            disabled={busy}
            onClick={() => setConfirmDelete(true)}
          >
            {pending === "delete" ? <Spinner /> : <Trash2Icon />}
          </IconActionButton>
          <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("settings.roleRowActions.roliButunlayOchirilsinmi", { label })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("settings.roleRowActions.rolVaUningRuxsatlar")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.bekorQilish")}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => void run("delete")}>
                  {t("common.ochirish")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
