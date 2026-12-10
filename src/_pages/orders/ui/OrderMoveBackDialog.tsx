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
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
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
import { getOrderActionError } from "../model/order-error";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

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
  const t = useTranslations();
  const formId = useId();
  const move = useMoveOrder();
  const targets = orderBackMoves[order.status];
  const [to, setTo] = useState<OrderStatus>(initial ?? targets[0]);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const erased = erasedDates(t, order.status, to);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const why = reason.trim();
    const noReason = why ? null : t("common.sababiniYozing");
    setReasonError(noReason);
    setError(null);
    if (noReason) return;
    onBusyChange(true);
    move.mutate(
      { id: order.id, status: to, reason: why },
      {
        onSuccess: () => {
          onBusyChange(false);
          toast.success(t("orders.moveBackForm.holat", { value: orderStatusLabels(t)[to] }));
          onDone(to);
        },
        onError: (failure) => {
          onBusyChange(false);
          setError(getOrderActionError(t, failure));
        },
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("common.oldingiHolatgaQaytarish")}</DialogTitle>
        <DialogDescription>
          {t("orders.moveBackForm.hozirHolatida", { moduleName: order.moduleName, value: orderStatusLabels(t)[order.status] })}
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
            <FieldLegend variant="label">{t("orders.moveBackForm.qaysiHolatga")}</FieldLegend>
            <RadioGroup
              value={to}
              onValueChange={(value) => setTo(value as OrderStatus)}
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
          <Field data-invalid={!!reasonError} data-disabled={move.isPending}>
            <FieldLabel htmlFor={`${formId}-reason`}>{t("common.sabab")}</FieldLabel>
            <Textarea
              id={`${formId}-reason`}
              rows={3}
              autoFocus
              maxLength={REASON_MAX_LENGTH}
              placeholder={t("orders.moveBackForm.masalanHolatAdashibOzgartirilgan")}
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
              <FieldDescription>{t("orders.moveBackForm.amallarTarixidaSaqlanadi")}</FieldDescription>
            )}
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={move.isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={move.isPending}>
          {move.isPending ? <Spinner data-icon="inline-start" /> : null}
          {t("common.qaytarish")}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Which recorded dates the move wipes (handoff §10, "Moving back"), as a sentence. */
function erasedDates(t: Translator, from: OrderStatus, to: OrderStatus): string | null {
  const accepted = (from === "ACCEPTED" || from === "CLOSED") && to !== "ACCEPTED";
  const delivered =
    (accepted || from === "DELIVERED") && (to === "IN_PROGRESS" || to === "NEW");
  if (accepted && delivered) return t("orders.orderMoveBackDialog.topshirilganVaQabulQilingan");
  if (accepted) return t("orders.orderMoveBackDialog.qabulQilinganSanaOchiriladi");
  if (delivered) return t("orders.orderMoveBackDialog.topshirilganSanaOchiriladi");
  return null;
}
