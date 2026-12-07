"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArchiveIcon,
  BanIcon,
  CheckCheckIcon,
  EllipsisIcon,
  HistoryIcon,
  LockIcon,
  PencilIcon,
  PlayIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SendIcon,
  Trash2Icon,
  Undo2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { orderBackMoves, orderStatusMoves, type OrderCard, type OrderStatus } from "@/entities/order";
import { ordersRoute } from "@/shared/config";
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
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Spinner } from "@/shared/ui/spinner";
import { useOrderAction } from "../api/order-mutations";
import { orderAccess } from "../model/order-access";
import { getOrderActionError } from "../model/order-error";
import { OrderFormDialog } from "./OrderFormDialog";
import { OrderManagerDialog } from "./OrderManagerDialog";
import { orderDoneMessages } from "./OrderRowActions";
import { moveLabel, useOrderStatusMove } from "./OrderStatusDialog";

type Confirm = "archive" | "delete";

const moveIcons: Record<OrderStatus, React.ReactNode> = {
  NEW: <RotateCcwIcon data-icon="inline-start" />,
  IN_PROGRESS: <PlayIcon data-icon="inline-start" />,
  DELIVERED: <SendIcon data-icon="inline-start" />,
  ACCEPTED: <CheckCheckIcon data-icon="inline-start" />,
  RETURNED: <Undo2Icon data-icon="inline-start" />,
  CLOSED: <LockIcon data-icon="inline-start" />,
  CANCELLED: <BanIcon data-icon="inline-start" />,
};

/**
 * The order page's buttons: the next steps of the status flow (the main one filled), edit,
 * and the rest in a menu (change the manager, move back, cancel, archive, delete for good).
 * Restoring is in the "arxivda" banner.
 */
export function OrderHeaderActions({
  order,
  permissions,
}: {
  order: OrderCard;
  permissions: readonly string[];
}) {
  const router = useRouter();
  const action = useOrderAction(order.id);
  const [editing, setEditing] = useState(false);
  const [changingManager, setChangingManager] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const access = orderAccess(order, permissions);
  const statusMove = useOrderStatusMove({ canMoveBack: access.canMoveBack });

  const moves = access.canMove ? orderStatusMoves[order.status] : [];
  const steps = moves.filter((to) => to !== "CANCELLED");
  const canCancel = moves.includes("CANCELLED");
  const canGoBack = access.canMoveBack && orderBackMoves[order.status].length > 0;
  const hasMenu = access.canEdit || canGoBack || canCancel || access.canArchive || access.canDelete;
  const busy = statusMove.busyId === order.id;

  const run = (kind: Confirm) =>
    action.mutate(kind, {
      onSuccess: () => {
        toast.success(orderDoneMessages[kind]);
        if (kind === "delete") router.replace(ordersRoute({ projectId: order.project.id }));
      },
      onError: (error) => toast.error(getOrderActionError(error)),
    });

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {steps.map((to, index) => (
        <Button
          key={to}
          variant={index === 0 ? "default" : "outline"}
          disabled={busy}
          onClick={() => statusMove.request(order, to)}
        >
          {busy && index === 0 ? <Spinner data-icon="inline-start" /> : moveIcons[to]}
          {moveLabel(order.status, to)}
        </Button>
      ))}
      {access.canEdit ? (
        <Button variant="outline" onClick={() => setEditing(true)}>
          <PencilIcon data-icon="inline-start" />
          Tahrirlash
        </Button>
      ) : null}
      {hasMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Boshqa amallar">
              {action.isPending ? <Spinner /> : <EllipsisIcon />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            {access.canEdit ? (
              <DropdownMenuItem onSelect={() => setChangingManager(true)}>
                <RefreshCwIcon />
                Menejerni almashtirish
              </DropdownMenuItem>
            ) : null}
            {canGoBack ? (
              <DropdownMenuItem onSelect={() => statusMove.requestBack(order)}>
                <HistoryIcon />
                Oldingi holatga qaytarish
              </DropdownMenuItem>
            ) : null}
            {canCancel ? (
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => statusMove.request(order, "CANCELLED")}
              >
                <BanIcon />
                Bekor qilish
              </DropdownMenuItem>
            ) : null}
            {(access.canEdit || canGoBack || canCancel) && (access.canArchive || access.canDelete) ? (
              <DropdownMenuSeparator />
            ) : null}
            {access.canArchive ? (
              <DropdownMenuItem disabled={action.isPending} onSelect={() => setConfirm("archive")}>
                <ArchiveIcon />
                Arxivlash
              </DropdownMenuItem>
            ) : null}
            {access.canDelete ? (
              <DropdownMenuItem
                variant="destructive"
                disabled={action.isPending}
                onSelect={() => setConfirm("delete")}
              >
                <Trash2Icon />
                Butunlay oʻchirish
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      {access.canEdit ? (
        <>
          <OrderFormDialog
            mode="edit"
            order={order}
            canReadAmounts={access.canReadAmounts}
            open={editing}
            onOpenChange={setEditing}
          />
          <OrderManagerDialog
            kind="order"
            order={order}
            open={changingManager}
            onOpenChange={setChangingManager}
          />
        </>
      ) : null}
      {statusMove.dialog}

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "delete"
                ? `${order.moduleName} butunlay oʻchirilsinmi?`
                : `${order.moduleName} arxivlansinmi?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "delete"
                ? "Buyurtma, uning jamoasi va menejer tarixi oʻchiriladi. Buni ortga qaytarib boʻlmaydi."
                : "Buyurtma roʻyxatdan yashiriladi va oʻzgartirib boʻlmaydi; keyin arxivdan tiklash mumkin."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              variant={confirm === "delete" ? "destructive" : "default"}
              onClick={() => confirm && run(confirm)}
            >
              {confirm === "delete" ? "Butunlay oʻchirish" : "Arxivlash"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
