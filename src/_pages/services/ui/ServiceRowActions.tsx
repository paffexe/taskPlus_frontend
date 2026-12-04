"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArchiveIcon, ArchiveRestoreIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import type { ServiceListItem } from "@/entities/service";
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
import { performServiceAction, type ServiceAction } from "../api/service-mutations";
import { getServiceActionError } from "../model/service-error";

const doneMessages: Record<ServiceAction, string> = {
  archive: "Xizmat arxivlandi",
  restore: "Xizmat arxivdan tiklandi",
  delete: "Xizmat butunlay oʻchirildi",
};

/**
 * Row buttons: edit, archive / restore (undo from the toast) and permanent delete for archived
 * services (asks first).
 */
export function ServiceRowActions({
  service,
  permissions,
  onEdit,
}: {
  service: ServiceListItem;
  permissions: readonly string[];
  onEdit: () => void;
}) {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState<ServiceAction | null>(null);

  const archived = !!service.archivedAt;
  const canUpdate = hasPermission(permissions, "services.update");
  const canArchive = hasPermission(permissions, "services.archive");
  const canDelete = hasPermission(permissions, "services.hard_delete");

  const run = async (action: ServiceAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performServiceAction(queryClient, service.id, action);
      const undo: ServiceAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? "Amal bekor qilindi" : doneMessages[action], {
        description: service.name,
        action:
          !isUndo && undo
            ? { label: "Qaytarish", onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getServiceActionError(error), { description: service.name });
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;

  return (
    // Above the row's stretched button, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
      {canUpdate && !archived ? (
        <ActionButton label="Tahrirlash" tone="info" disabled={busy} onClick={onEdit}>
          <PencilIcon />
        </ActionButton>
      ) : null}

      {canArchive ? (
        archived ? (
          <ActionButton
            label="Arxivdan tiklash"
            tone="success"
            disabled={busy}
            lockedReason={
              service.category.archivedAt ? "kategoriyasi arxivda, avval uni tiklang" : null
            }
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label="Arxivlash"
            tone="warning"
            disabled={busy}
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
                <AlertDialogTitle>{service.name} butunlay oʻchirilsinmi?</AlertDialogTitle>
                <AlertDialogDescription>
                  Xizmat katalogdan oʻchiriladi. Buni ortga qaytarib boʻlmaydi.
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
