"use client";

import { useId, useState, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import {
  canUndoMove,
  moveTakesDate,
  orderStatusLabels,
  type OrderListItem,
  type OrderStatus,
} from "@/entities/order";
import { ApiError } from "@/shared/api";
import { todayDateOnly } from "@/shared/lib/format-date";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertDescription } from "@/shared/ui/alert";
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
import { DatePicker } from "@/shared/ui/date-picker";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useMoveOrder } from "../api/order-mutations";
import { dateRuleError, getOrderActionError } from "../model/order-error";

/** What a status button says: the step, as the user takes it. */
export function moveLabel(from: OrderStatus, to: OrderStatus): string {
  switch (to) {
    case "IN_PROGRESS":
      return from === "RETURNED" ? "Qayta ishlashni boshlash" : "Ishni boshlash";
    case "DELIVERED":
      return "Topshirildi";
    case "ACCEPTED":
      return "Qabul qilindi";
    case "RETURNED":
      return "Qaytarildi";
    case "CLOSED":
      return "Yopish";
    case "CANCELLED":
      return "Bekor qilish";
    case "NEW":
      return "Qayta ochish";
  }
}

type MoveOrder = Pick<OrderListItem, "id" | "moduleName" | "status">;
type Pending = { order: MoveOrder; to: OrderStatus };

/** Longest `reason` the backend keeps. */
const REASON_MAX_LENGTH = 500;

/**
 * Moves an order to another status. Delivered and Accepted ask for the date (today unless
 * changed) and cancelling asks for an optional reason. Other moves ask for confirmation when
 * they can't be taken back, and go straight away when they can.
 * Render `dialog` once; call `request` from buttons or a kanban drop.
 */
export function useOrderStatusMove({ onMoved }: { onMoved?: (to: OrderStatus) => void } = {}) {
  const move = useMoveOrder();
  const [pending, setPending] = useState<Pending | null>(null);
  const [open, setOpen] = useState(false);

  const run = (order: MoveOrder, to: OrderStatus) =>
    move.mutate(
      { id: order.id, status: to },
      {
        onSuccess: () => {
          toast.success(`Holat: ${orderStatusLabels[to]}`);
          onMoved?.(to);
        },
        onError: (error) => toast.error(getOrderActionError(error)),
      },
    );

  const request = (order: MoveOrder, to: OrderStatus) => {
    if (!moveHasForm(to) && canUndoMove(order.status, to)) {
      run(order, to);
      return;
    }
    setPending({ order, to });
    setOpen(true);
  };

  const dialog: ReactNode = !pending ? null : moveHasForm(pending.to) ? (
    <OrderStatusDialog
      order={pending.order}
      to={pending.to}
      open={open}
      onOpenChange={setOpen}
      onMoved={onMoved}
    />
  ) : (
    <ConfirmMoveDialog
      order={pending.order}
      to={pending.to}
      open={open}
      onOpenChange={setOpen}
      onConfirm={() => run(pending.order, pending.to)}
    />
  );

  return {
    request,
    dialog,
    /** The order being moved without a form, while it saves. */
    busyId: move.isPending ? (move.variables?.id ?? null) : null,
  };
}

/** Moves that ask for something (a date, a reason), so their form is the confirmation. */
function moveHasForm(to: OrderStatus): boolean {
  return moveTakesDate(to) || to === "CANCELLED";
}

/** "Are you sure?" before a move that can't be taken back. */
function ConfirmMoveDialog({
  order,
  to,
  open,
  onOpenChange,
  onConfirm,
}: {
  order: MoveOrder;
  to: OrderStatus;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirmTitle(order.status, to)}</AlertDialogTitle>
          <AlertDialogDescription>
            {to === "CLOSED"
              ? `${order.moduleName} yopiladi. Yopilgan buyurtmani oʻzgartirib ham, qayta ochib ham boʻlmaydi.`
              : `${order.moduleName} “${orderStatusLabels[to]}” holatiga oʻtadi${
                  to === "RETURNED" ? ", topshirilgan sanasi oʻchiriladi" : ""
                }. Uni toʻgʻridan-toʻgʻri “${orderStatusLabels[order.status]}” holatiga qaytarib boʻlmaydi.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {/* Not "Bekor qilish": here that means cancelling the order. */}
          <AlertDialogCancel>Ortga</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{moveLabel(order.status, to)}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function confirmTitle(from: OrderStatus, to: OrderStatus): string {
  switch (to) {
    case "IN_PROGRESS":
      return from === "RETURNED" ? "Qayta ishlash boshlansinmi?" : "Ish boshlansinmi?";
    case "RETURNED":
      return "Qaytarildi deb belgilansinmi?";
    case "CLOSED":
      return "Buyurtma yopilsinmi?";
    default:
      return "Holat oʻzgartirilsinmi?";
  }
}

function OrderStatusDialog({
  order,
  to,
  open,
  onOpenChange,
  onMoved,
}: {
  order: MoveOrder;
  to: OrderStatus;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMoved?: (to: OrderStatus) => void;
}) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <StatusForm
          key={formKey}
          order={order}
          to={to}
          onBusyChange={setBusy}
          onDone={() => {
            onOpenChange(false);
            onMoved?.(to);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

const titles: Partial<Record<OrderStatus, string>> = {
  DELIVERED: "Topshirildi deb belgilash",
  ACCEPTED: "Qabul qilindi deb belgilash",
  CANCELLED: "Buyurtmani bekor qilish",
};

function StatusForm({
  order,
  to,
  onBusyChange,
  onDone,
}: {
  order: MoveOrder;
  to: OrderStatus;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const formId = useId();
  const move = useMoveOrder();
  const today = todayDateOnly();
  const [date, setDate] = useState(today);
  const [reason, setReason] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const withDate = moveTakesDate(to);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (withDate) {
      if (!date) return setDateError("Sanani tanlang");
      if (date > today) return setDateError("Kelajakdagi sana boʻlmaydi");
    }
    setDateError(null);
    setError(null);
    onBusyChange(true);
    const why = reason.trim();
    move.mutate(
      {
        id: order.id,
        status: to,
        ...(withDate && date !== today ? { date } : {}),
        ...(why ? { reason: why } : {}),
      },
      {
        onSuccess: () => {
          onBusyChange(false);
          toast.success(`Holat: ${orderStatusLabels[to]}`);
          onDone();
        },
        onError: (failure) => {
          onBusyChange(false);
          // Date rules come back naming deliveredAt / acceptedAt: show them on the date field.
          const dateRule =
            failure instanceof ApiError ? failure.messages.map(dateRuleError).find(Boolean) : null;
          if (withDate && dateRule) setDateError(dateRule.message);
          else setError(getOrderActionError(failure));
        },
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{titles[to]}</DialogTitle>
        <DialogDescription>
          {to === "DELIVERED"
            ? `${order.moduleName} mijozga topshirildi.`
            : to === "ACCEPTED"
              ? `Mijoz ${order.moduleName} ishini qabul qildi. Buni ortga qaytarib boʻlmaydi.`
              : `${order.moduleName}. Bekor qilingan buyurtmani oʻzgartirib boʻlmaydi. Qayta ochilsa, “${orderStatusLabels.NEW}” holatidan boshlanadi.`}
        </DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          {error ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          {withDate ? (
            <Field data-invalid={!!dateError} data-disabled={move.isPending}>
              <FieldLabel htmlFor="order-status-date">
                {to === "DELIVERED" ? "Topshirilgan sana" : "Qabul qilingan sana"}
              </FieldLabel>
              <DatePicker
                id="order-status-date"
                value={date}
                onChange={setDate}
                fromYear={2015}
                toYear={Number(today.slice(0, 4))}
                disabled={move.isPending}
                aria-invalid={!!dateError}
              />
              {dateError ? (
                <FieldError>{dateError}</FieldError>
              ) : (
                <FieldDescription>
                  Bugun boʻlmasa, haqiqiy sanani tanlang. Kelajakdagi sana boʻlmaydi.
                </FieldDescription>
              )}
            </Field>
          ) : (
            <Field data-disabled={move.isPending}>
              <FieldLabel htmlFor="order-status-reason">
                Sabab <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
              </FieldLabel>
              <Textarea
                id="order-status-reason"
                rows={3}
                autoFocus
                maxLength={REASON_MAX_LENGTH}
                placeholder="Masalan: mijoz loyihani toʻxtatdi"
                disabled={move.isPending}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <FieldDescription>Amallar tarixida saqlanadi.</FieldDescription>
            </Field>
          )}
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={move.isPending}>
            {to === "CANCELLED" ? "Ortga" : "Bekor qilish"}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          form={formId}
          variant={to === "CANCELLED" ? "destructive" : "default"}
          disabled={move.isPending}
        >
          {move.isPending ? <Spinner data-icon="inline-start" /> : null}
          {to === "CANCELLED" ? "Bekor qilish" : "Saqlash"}
        </Button>
      </DialogFooter>
    </>
  );
}
