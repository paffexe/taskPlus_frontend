"use client";

import { useId, useState, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import {
  canUndoMove,
  isBackMove,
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
import { REASON_MAX_LENGTH } from "../config/limits";
import { dateRuleError, getOrderActionError } from "../model/order-error";
import { OrderMoveBackDialog } from "./OrderMoveBackDialog";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** What a status button says: the step, as the user takes it. */
export function moveLabel(t: Translator, from: OrderStatus, to: OrderStatus): string {
  switch (to) {
    case "IN_PROGRESS":
      return t("orders.orderStatusDialog.ishniBoshlash");
    case "DELIVERED":
      return t("orders.orderStatusDialog.topshirildi");
    case "ACCEPTED":
      return t("orders.orderStatusDialog.qabulQilindi");
    case "CLOSED":
      return t("orders.orderStatusDialog.yopish");
    case "CANCELLED":
      return t("orders.orderStatusDialog.bekorQilish");
    case "NEW":
      return t("orders.orderStatusDialog.qaytaOchish");
  }
}

type MoveOrder = Pick<OrderListItem, "id" | "moduleName" | "status">;
/** `back`: to an earlier status, `to` being only the one offered first. */
type Pending =
  | { kind: "step"; order: MoveOrder; to: OrderStatus }
  | { kind: "back"; order: MoveOrder; to?: OrderStatus };

/**
 * Moves an order to another status. Delivered and Accepted ask for the date (today unless
 * changed) and cancelling asks for an optional reason. Other moves ask for confirmation when
 * no ordinary move undoes them, and go straight away when one does. Moves back to an earlier
 * status have their own dialog, which needs a reason.
 * Render `dialog` once; call `request` from buttons or a kanban drop.
 */
export function useOrderStatusMove({
  canMoveBack,
  onMoved,
}: {
  /** `orders.revert_status`: what the dialogs say about undoing the move depends on it. */
  canMoveBack: boolean;
  onMoved?: (to: OrderStatus) => void;
}) {
  const t = useTranslations();
  const move = useMoveOrder();
  const [pending, setPending] = useState<Pending | null>(null);
  const [open, setOpen] = useState(false);

  const run = (order: MoveOrder, to: OrderStatus) =>
    move.mutate(
      { id: order.id, status: to },
      {
        onSuccess: () => {
          toast.success(t("common.statusValue", { value: orderStatusLabels(t)[to] }));
          onMoved?.(to);
        },
        onError: (error) => toast.error(getOrderActionError(t, error)),
      },
    );

  const request = (order: MoveOrder, to: OrderStatus) => {
    if (isBackMove(order.status, to)) {
      requestBack(order, to);
      return;
    }
    if (!moveHasForm(to) && canUndoMove(order.status, to)) {
      run(order, to);
      return;
    }
    setPending({ kind: "step", order, to });
    setOpen(true);
  };

  const requestBack = (order: MoveOrder, to?: OrderStatus) => {
    setPending({ kind: "back", order, to });
    setOpen(true);
  };

  const dialog: ReactNode = !pending ? null : pending.kind === "back" ? (
    <OrderMoveBackDialog
      order={pending.order}
      to={pending.to}
      open={open}
      onOpenChange={setOpen}
      onMoved={onMoved}
    />
  ) : moveHasForm(pending.to) ? (
    <OrderStatusDialog
      order={pending.order}
      to={pending.to}
      canMoveBack={canMoveBack}
      open={open}
      onOpenChange={setOpen}
      onMoved={onMoved}
    />
  ) : (
    <ConfirmMoveDialog
      order={pending.order}
      to={pending.to}
      canMoveBack={canMoveBack}
      open={open}
      onOpenChange={setOpen}
      onConfirm={() => run(pending.order, pending.to)}
    />
  );

  return {
    request,
    requestBack,
    dialog,
    /** The order being moved without a form, while it saves. */
    busyId: move.isPending ? (move.variables?.id ?? null) : null,
  };
}

/** Moves that ask for something (a date, a reason), so their form is the confirmation. */
function moveHasForm(to: OrderStatus): boolean {
  return moveTakesDate(to) || to === "CANCELLED";
}

/** What it takes to undo the move, as the dialogs say it. */
function undoText(t: Translator, from: OrderStatus, to: OrderStatus, canMoveBack: boolean): string {
  if (!isBackMove(to, from)) {
    return t("orders.orderStatusDialog.uniTogridanTogriHolatiga", { value: orderStatusLabels(t)[from] });
  }
  return canMoveBack
    ? t("orders.orderStatusDialog.adashsangizSababiniYozibOrtga")
    : t("orders.orderStatusDialog.uniFaqatMaxsusRuxsati");
}

/** "Are you sure?" before a move that isn't simply taken back. */
function ConfirmMoveDialog({
  order,
  to,
  canMoveBack,
  open,
  onOpenChange,
  onConfirm,
}: {
  order: MoveOrder;
  to: OrderStatus;
  canMoveBack: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const t = useTranslations();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirmTitle(t, order.status, to)}</AlertDialogTitle>
          <AlertDialogDescription>
            {to === "CLOSED"
              ? t("orders.confirmMoveDialog.yopiladiYopilganBuyurtmaniOzgartirib", { moduleName: order.moduleName })
              : t("orders.confirmMoveDialog.holatigaOtadi", { moduleName: order.moduleName, value: orderStatusLabels(t)[to] })}{" "}
            {undoText(t, order.status, to, canMoveBack)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {/* Not "Bekor qilish": here that means cancelling the order. */}
          <AlertDialogCancel>{t("common.ortga")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{moveLabel(t, order.status, to)}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function confirmTitle(t: Translator, from: OrderStatus, to: OrderStatus): string {
  switch (to) {
    case "IN_PROGRESS":
      return t("orders.orderStatusDialog.ishBoshlansinmi");
    case "CLOSED":
      return t("orders.orderStatusDialog.buyurtmaYopilsinmi");
    default:
      return t("orders.orderStatusDialog.holatOzgartirilsinmi");
  }
}

function OrderStatusDialog({
  order,
  to,
  canMoveBack,
  open,
  onOpenChange,
  onMoved,
}: {
  order: MoveOrder;
  to: OrderStatus;
  canMoveBack: boolean;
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
          canMoveBack={canMoveBack}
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

const titles = (t: Translator): Partial<Record<OrderStatus, string>> => ({
  DELIVERED: t("orders.orderStatusDialog.titles.DELIVERED"),
  ACCEPTED: t("orders.orderStatusDialog.titles.ACCEPTED"),
  CANCELLED: t("orders.orderStatusDialog.titles.CANCELLED"),
});

function StatusForm({
  order,
  to,
  canMoveBack,
  onBusyChange,
  onDone,
}: {
  order: MoveOrder;
  to: OrderStatus;
  canMoveBack: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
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
      if (!date) return setDateError(t("common.sananiTanlang"));
      if (date > today) return setDateError(t("common.kelajakdagiSanaBolmaydi"));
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
          toast.success(t("common.statusValue", { value: orderStatusLabels(t)[to] }));
          onDone();
        },
        onError: (failure) => {
          onBusyChange(false);
          // Date rules come back naming deliveredAt / acceptedAt: show them on the date field.
          const dateRule =
            failure instanceof ApiError ? failure.messages.map((text) => dateRuleError(t, text)).find(Boolean) : null;
          if (withDate && dateRule) setDateError(dateRule.message);
          else setError(getOrderActionError(t, failure));
        },
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{titles(t)[to]}</DialogTitle>
        <DialogDescription>
          {to === "DELIVERED"
            ? t("orders.statusForm.mijozgaTopshirildi", { moduleName: order.moduleName })
            : to === "ACCEPTED"
              ? t("orders.statusForm.mijozIshiniQabulQildi", { moduleName: order.moduleName, value: undoText(t, order.status, to, canMoveBack) })
              : t("orders.statusForm.bekorQilinganBuyurtmaniOzgartirib", { moduleName: order.moduleName, NEW: orderStatusLabels(t).NEW })}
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
                {to === "DELIVERED" ? t("orders.statusForm.topshirilganSana") : t("orders.statusForm.qabulQilinganSana")}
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
                  {t("orders.statusForm.bugunBolmasaHaqiqiySanani")}
                </FieldDescription>
              )}
            </Field>
          ) : (
            <Field data-disabled={move.isPending}>
              <FieldLabel htmlFor="order-status-reason">
                {t("common.sabab")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
              </FieldLabel>
              <Textarea
                id="order-status-reason"
                rows={3}
                autoFocus
                maxLength={REASON_MAX_LENGTH}
                placeholder={t("orders.statusForm.masalanMijozLoyihaniToxtatdi")}
                disabled={move.isPending}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <FieldDescription>{t("orders.statusForm.amallarTarixidaSaqlanadi")}</FieldDescription>
            </Field>
          )}
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={move.isPending}>
            {to === "CANCELLED" ? t("common.ortga") : t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          form={formId}
          variant={to === "CANCELLED" ? "destructive" : "default"}
          disabled={move.isPending}
        >
          {move.isPending ? <Spinner data-icon="inline-start" /> : null}
          {to === "CANCELLED" ? t("common.bekorQilish") : t("common.saqlash")}
        </Button>
      </DialogFooter>
    </>
  );
}
