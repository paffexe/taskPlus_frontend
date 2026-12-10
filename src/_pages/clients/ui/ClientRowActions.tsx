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
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const doneMessages = (t: Translator): Record<ClientAction, string> => ({
  archive: t("clients.clientRowActions.archive"),
  restore: t("clients.clientRowActions.restore"),
  delete: t("clients.clientRowActions.delete"),
});

type ClientRowActionsProps = {
  client: ClientListItem;
  permissions: readonly string[];
};

/**
 * Row buttons: edit (modal), archive / restore (undo from the toast, no confirmation), and
 * permanent delete for archived clients (asks first).
 */
export function ClientRowActions({ client, permissions }: ClientRowActionsProps) {
  const t = useTranslations();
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
      toast.success(isUndo ? t("common.amalBekorQilindi") : doneMessages(t)[action], {
        action:
          !isUndo && undo
            ? { label: t("common.qaytarish"), onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getClientActionError(t, error));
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
            label={t("common.tahrirlash")}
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
            label={t("common.arxivdanTiklash")}
            tone="success"
            disabled={busy}
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label={t("common.arxivlash")}
            tone="warning"
            disabled={busy}
            lockedReason={client.branchesCount > 0 ? t("clients.clientRowActions.avvalFiliallariniArxivlang") : null}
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
                <AlertDialogTitle>{t("common.deleteForever", { name: client.name })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("clients.clientRowActions.mijozVaUningBarcha")}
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
