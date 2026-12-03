"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArchiveIcon, ArchiveRestoreIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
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
import { performClientAction, type ClientAction } from "../api/client-mutations";
import type { ClientListItem } from "../api/clients";
import { getClientActionError } from "../model/client-error";
import { ClientFormDialog } from "./ClientFormDialog";

const doneMessages: Record<ClientAction, string> = {
  archive: "Mijoz arxivlandi",
  restore: "Mijoz arxivdan tiklandi",
  delete: "Mijoz butunlay oʻchirildi",
};

type ClientRowActionsProps = {
  client: ClientListItem;
  permissions: readonly string[];
};

/**
 * Row buttons: edit (modal), archive / restore (undo from the toast, no confirmation), and
 * permanent delete for archived clients (asks first).
 */
export function ClientRowActions({ client, permissions }: ClientRowActionsProps) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState<ClientAction | null>(null);

  const archived = !!client.archivedAt;
  const canUpdate = hasPermission(permissions, "clients.update");
  const canArchive = hasPermission(permissions, "clients.archive");
  const canDelete = hasPermission(permissions, "clients.hard_delete");

  // Runs outside the row's lifetime: archiving removes the row, the toast must still show.
  const run = async (action: ClientAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performClientAction(queryClient, client.id, action);
      const undo: ClientAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? "Amal bekor qilindi" : doneMessages[action], {
        description: client.name,
        action:
          !isUndo && undo
            ? { label: "Qaytarish", onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getClientActionError(error), { description: client.name });
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;

  return (
    // Above the row's stretched link, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
      {canUpdate && !archived ? (
        <>
          <ActionButton
            label="Tahrirlash"
            tone="info"
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            <PencilIcon />
          </ActionButton>
          <ClientFormDialog mode="edit" client={client} open={editing} onOpenChange={setEditing} />
        </>
      ) : null}

      {canArchive ? (
        archived ? (
          <ActionButton
            label="Arxivdan tiklash"
            tone="success"
            disabled={busy}
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label="Arxivlash"
            tone="warning"
            disabled={busy}
            lockedReason={client.branchesCount > 0 ? "avval filiallarini arxivlang" : null}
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
                <AlertDialogTitle>{client.name} butunlay oʻchirilsinmi?</AlertDialogTitle>
                <AlertDialogDescription>
                  Mijoz va uning barcha kontaktlari oʻchiriladi. Buni ortga qaytarib boʻlmaydi.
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
