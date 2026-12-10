"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArchiveIcon, ArchiveRestoreIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import type { OrderListItem } from "@/entities/order";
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
import { performOrderAction, type OrderAction } from "../api/order-mutations";
import { getOrderActionError } from "../model/order-error";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

export const orderDoneMessages = (t: Translator): Record<OrderAction, string> => ({
  archive: t("orders.orderRowActions.archive"),
  restore: t("orders.orderRowActions.restore"),
  delete: t("orders.orderRowActions.delete"),
});

/** Why a parent keeps the order read-only, or null. */
export function parentArchivedReason(t: Translator, order: Pick<OrderListItem, "client" | "project">): string | null {
  if (order.client.archivedAt) return t("orders.orderRowActions.mijozArxivdaAvvalUni");
  if (order.project.archivedAt) return t("orders.orderRowActions.loyihaArxivdaAvvalUni");
  return null;
}

/**
 * Row buttons: archive / restore (undo from the toast) and permanent delete for archived
 * orders (asks first). Everything else happens on the order page.
 */
export function OrderRowActions({
  order,
  permissions,
}: {
  order: OrderListItem;
  permissions: readonly string[];
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState<OrderAction | null>(null);

  const archived = !!order.archivedAt;
  const canArchive = hasPermission(permissions, "orders.archive");
  const canDelete = hasPermission(permissions, "orders.hard_delete");
  if (!canArchive && !(canDelete && archived)) return null;

  const run = async (action: OrderAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performOrderAction(queryClient, order.id, action);
      const undo: OrderAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? t("common.amalBekorQilindi") : orderDoneMessages(t)[action], {
        action:
          !isUndo && undo
            ? { label: t("common.qaytarish"), onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getOrderActionError(t, error));
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;
  const locked = parentArchivedReason(t, order);

  return (
    // Above the row's stretched link, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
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
                <AlertDialogTitle>{t("orders.orderRowActions.butunlayOchirilsinmi", { moduleName: order.moduleName })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("orders.orderRowActions.buyurtmaUningJamoasiVa")}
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
