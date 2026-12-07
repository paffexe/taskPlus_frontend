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

export const orderDoneMessages: Record<OrderAction, string> = {
  archive: "Buyurtma arxivlandi",
  restore: "Buyurtma arxivdan tiklandi",
  delete: "Buyurtma butunlay oʻchirildi",
};

/** Why a parent keeps the order read-only, or null. */
export function parentArchivedReason(order: Pick<OrderListItem, "client" | "project">): string | null {
  if (order.client.archivedAt) return "mijoz arxivda, avval uni tiklang";
  if (order.project.archivedAt) return "loyiha arxivda, avval uni tiklang";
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
      toast.success(isUndo ? "Amal bekor qilindi" : orderDoneMessages[action], {
        action:
          !isUndo && undo
            ? { label: "Qaytarish", onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getOrderActionError(error));
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;
  const locked = parentArchivedReason(order);

  return (
    // Above the row's stretched link, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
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
                <AlertDialogTitle>{order.moduleName} butunlay oʻchirilsinmi?</AlertDialogTitle>
                <AlertDialogDescription>
                  Buyurtma, uning jamoasi va menejer tarixi oʻchiriladi. Buni ortga qaytarib
                  boʻlmaydi.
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
