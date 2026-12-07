"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import {
  OrderStatusBadge,
  orderBackMoves,
  orderStatusLabels,
  type OrderListItem,
  type OrderStatus,
} from "@/entities/order";
import { ApiError } from "@/shared/api";
import { todayDateOnly } from "@/shared/lib/format-date";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertDescription } from "@/shared/ui/alert";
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/shared/ui/field";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useMoveOrder } from "../api/order-mutations";
import { REASON_MAX_LENGTH } from "../config/limits";
import { dateRuleError, getOrderActionError } from "../model/order-error";

type MoveBackProps = {
  order: Pick<OrderListItem, "id" | "moduleName" | "status">;
  /** The status picked first (the column a card was dropped on); else the nearest one. */
  to?: OrderStatus;
};

/** Puts an order back to an earlier status after a mistake (`orders.revert_status`). */
export function OrderMoveBackDialog({
  open,
  onOpenChange,
  onMoved,
  ...props
}: MoveBackProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMoved?: (to: OrderStatus) => void;
}) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <MoveBackForm
          key={formKey}
          {...props}
          onBusyChange={setBusy}
          onDone={(to) => {
            onOpenChange(false);
            onMoved?.(to);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function MoveBackForm({
  order,
  to: initial,
  onBusyChange,
  onDone,
}: MoveBackProps & {
  onBusyChange: (busy: boolean) => void;
  onDone: (to: OrderStatus) => void;
}) {
  const formId = useId();
  const move = useMoveOrder();
  const today = todayDateOnly();
  const targets = orderBackMoves[order.status];
  const [to, setTo] = useState<OrderStatus>(initial ?? targets[0]);
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(today);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Returning the order erased its delivery date; other moves back keep the date they need.
  const withDate = order.status === "RETURNED" && to === "DELIVERED";
  const erased = erasedDates(order.status, to);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const why = reason.trim();
    const noReason = why ? null : "Sababini yozing";
    const badDate = !withDate
      ? null
      : !date
        ? "Sanani tanlang"
        : date > today
          ? "Kelajakdagi sana boʻlmaydi"
          : null;
    setReasonError(noReason);
    setDateError(badDate);
    setError(null);
    if (noReason || badDate) return;
    onBusyChange(true);
    move.mutate(
      { id: order.id, status: to, reason: why, ...(withDate ? { date } : {}) },
      {
        onSuccess: () => {
          onBusyChange(false);
          toast.success(`Holat: ${orderStatusLabels[to]}`);
          onDone(to);
        },
        onError: (failure) => {
          onBusyChange(false);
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
        <DialogTitle>Oldingi holatga qaytarish</DialogTitle>
        <DialogDescription>
          {order.moduleName} hozir “{orderStatusLabels[order.status]}” holatida.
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
          <FieldSet>
            <FieldLegend variant="label">Qaysi holatga</FieldLegend>
            <RadioGroup
              value={to}
              onValueChange={(value) => {
                setTo(value as OrderStatus);
                setDateError(null);
              }}
              disabled={move.isPending}
              className="gap-2"
            >
              {targets.map((status) => (
                <label
                  key={status}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary"
                >
                  <RadioGroupItem value={status} />
                  <OrderStatusBadge status={status} />
                </label>
              ))}
            </RadioGroup>
            {erased ? <FieldDescription>{erased}</FieldDescription> : null}
          </FieldSet>
          {withDate ? (
            <Field data-invalid={!!dateError} data-disabled={move.isPending}>
              <FieldLabel htmlFor={`${formId}-date`}>Topshirilgan sana</FieldLabel>
              <DatePicker
                id={`${formId}-date`}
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
                  Qaytarilganda oʻchirilgan edi: haqiqiy sanani tanlang.
                </FieldDescription>
              )}
            </Field>
          ) : null}
          <Field data-invalid={!!reasonError} data-disabled={move.isPending}>
            <FieldLabel htmlFor={`${formId}-reason`}>Sabab</FieldLabel>
            <Textarea
              id={`${formId}-reason`}
              rows={3}
              autoFocus
              maxLength={REASON_MAX_LENGTH}
              placeholder="Masalan: holat adashib oʻzgartirilgan"
              disabled={move.isPending}
              aria-invalid={!!reasonError}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError(null);
              }}
            />
            {reasonError ? (
              <FieldError>{reasonError}</FieldError>
            ) : (
              <FieldDescription>Amallar tarixida saqlanadi.</FieldDescription>
            )}
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={move.isPending}>
            Bekor qilish
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={move.isPending}>
          {move.isPending ? <Spinner data-icon="inline-start" /> : null}
          Qaytarish
        </Button>
      </DialogFooter>
    </>
  );
}

/** Which recorded dates the move wipes (handoff §10, "Moving back"), as a sentence. */
function erasedDates(from: OrderStatus, to: OrderStatus): string | null {
  const accepted = (from === "ACCEPTED" || from === "CLOSED") && to !== "ACCEPTED";
  const delivered =
    (accepted || from === "DELIVERED") && (to === "IN_PROGRESS" || to === "NEW");
  if (accepted && delivered) return "Topshirilgan va qabul qilingan sanalar oʻchiriladi.";
  if (accepted) return "Qabul qilingan sana oʻchiriladi.";
  if (delivered) return "Topshirilgan sana oʻchiriladi.";
  return null;
}
