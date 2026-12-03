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

const doneMessages: Record<RoleAction, string> = {
  archive: "Rol arxivlandi",
  restore: "Rol arxivdan tiklandi",
  delete: "Rol butunlay oʻchirildi",
};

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
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<RoleAction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const archived = !!role.archivedAt;
  const label = getRoleLabel(role.key, role.name);
  const canUpdate = hasPermission(permissions, "roles.update") && !archived;
  const canArchive = hasPermission(permissions, "roles.archive") && !role.isSystem;
  const canDelete = hasPermission(permissions, "roles.hard_delete") && !role.isSystem && archived;

  // Runs outside the row's lifetime: the row moves to the other tab, the toast must still show.
  const run = async (action: RoleAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performRoleAction(queryClient, role.id, action);
      const undo = undoRoleAction[action];
      toast.success(isUndo ? "Amal bekor qilindi" : doneMessages[action], {
        description: label,
        action:
          !isUndo && undo
            ? {
                label: "Qaytarish",
                onClick: () => void run(undo, { isUndo: true }),
              }
            : undefined,
      });
    } catch (error) {
      toast.error(getRoleActionError(error), { description: label });
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;

  return (
    <div className="flex items-center justify-end gap-0.5">
      <IconActionButton
        label={canUpdate ? "Tahrirlash" : "Koʻrish"}
        tone="info"
        disabled={busy}
        onClick={onOpen}
      >
        {canUpdate ? <PencilIcon /> : <EyeIcon />}
      </IconActionButton>

      {canArchive ? (
        archived ? (
          <IconActionButton
            label="Arxivdan tiklash"
            tone="success"
            disabled={busy}
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </IconActionButton>
        ) : (
          <IconActionButton
            label="Arxivlash"
            tone="warning"
            disabled={busy}
            lockedReason={roleArchiveLockReason(actor, role)}
            onClick={() => run("archive")}
          >
            {pending === "archive" ? <Spinner /> : <ArchiveIcon />}
          </IconActionButton>
        )
      ) : null}

      {canDelete ? (
        <>
          <IconActionButton
            label="Butunlay oʻchirish"
            tone="destructive"
            disabled={busy}
            onClick={() => setConfirmDelete(true)}
          >
            {pending === "delete" ? <Spinner /> : <Trash2Icon />}
          </IconActionButton>
          <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>“{label}” roli butunlay oʻchirilsinmi?</AlertDialogTitle>
                <AlertDialogDescription>
                  Rol va uning ruxsatlar roʻyxati oʻchib ketadi. Buni qaytarib boʻlmaydi.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => void run("delete")}>
                  Oʻchirish
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
