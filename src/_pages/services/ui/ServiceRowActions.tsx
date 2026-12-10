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
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const doneMessages = (t: Translator): Record<ServiceAction, string> => ({
  archive: t("services.serviceRowActions.archive"),
  restore: t("services.serviceRowActions.restore"),
  delete: t("services.serviceRowActions.delete"),
});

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
  const t = useTranslations();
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
      toast.success(isUndo ? t("common.amalBekorQilindi") : doneMessages(t)[action], {
        action:
          !isUndo && undo
            ? { label: t("common.qaytarish"), onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getServiceActionError(t, error));
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;

  return (
    // Above the row's stretched button, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
      {canUpdate && !archived ? (
        <ActionButton label={t("common.tahrirlash")} tone="info" disabled={busy} onClick={onEdit}>
          <PencilIcon />
        </ActionButton>
      ) : null}

      {canArchive ? (
        archived ? (
          <ActionButton
            label={t("common.arxivdanTiklash")}
            tone="success"
            disabled={busy}
            lockedReason={
              service.category.archivedAt ? t("services.serviceRowActions.kategoriyasiArxivdaAvvalUni") : null
            }
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label={t("common.arxivlash")}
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
                <AlertDialogTitle>{t("services.serviceRowActions.butunlayOchirilsinmi", { name: service.name })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("services.serviceRowActions.xizmatKatalogdanOchiriladiBuni")}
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
