"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { MANAGER_REASON_MAX_LENGTH, ManagerPicker, type PickedManager } from "@/entities/manager";
import type { OrderCard } from "@/entities/order";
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
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useReassignOrders, useSetOrderManager } from "../api/order-mutations";
import { getOrderActionError } from "../model/order-error";
import { useTranslations } from "next-intl";

type Target =
  /** One order: PUT /orders/:id/manager. */
  | { kind: "order"; order: OrderCard }
  /**
   * Every open order of one manager (e.g. someone who is leaving):
   * POST /orders/reassign-manager without a project or client.
   */
  | {
      kind: "all";
      from: PickedManager;
      count: number;
      /** After the move: e.g. show the new manager's orders. */
      onMoved?: (to: PickedManager) => void;
    };

type OrderManagerDialogProps = Target & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Changes an order's manager, or moves all of one manager's open orders to another. */
export function OrderManagerDialog(props: OrderManagerDialogProps) {
  const { open, onOpenChange } = props;
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  const target: Target =
    props.kind === "order"
      ? { kind: "order", order: props.order }
      : { kind: "all", from: props.from, count: props.count, onMoved: props.onMoved };
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <ManagerForm
          key={formKey}
          target={target}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ManagerForm({
  target,
  onBusyChange,
  onDone,
}: {
  target: Target;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const order = target.kind === "order" ? target.order : null;
  const from = target.kind === "order" ? target.order.manager : target.from;
  const setManager = useSetOrderManager(order?.id ?? 0);
  const reassign = useReassignOrders();
  const [manager, setManagerValue] = useState<PickedManager | null>(order ? from : null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = setManager.isPending || reassign.isPending;
  const changed = !!manager && manager.id !== from.id;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!manager || !changed) return;
    setError(null);
    onBusyChange(true);
    const why = reason.trim() || undefined;
    const onError = (failure: unknown) => {
      onBusyChange(false);
      setError(getOrderActionError(t, failure));
    };
    if (order) {
      setManager.mutate(
        { managerId: manager.id, reason: why },
        {
          onSuccess: () => {
            onBusyChange(false);
            toast.success(t("common.menejerAlmashtirildi"));
            onDone();
          },
          onError,
        },
      );
      return;
    }
    reassign.mutate(
      { fromManagerId: from.id, toManagerId: manager.id, ...(why ? { reason: why } : {}) },
      {
        onSuccess: ({ moved }) => {
          onBusyChange(false);
          toast.success(t("orders.managerForm.taBuyurtmaOtkazildi", { moved }));
          onDone();
          if (target.kind === "all") target.onMoved?.(manager);
        },
        onError,
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {order ? t("common.menejerniAlmashtirish") : t("orders.managerForm.buyurtmalarniBoshqaMenejergaOtkazish")}
        </DialogTitle>
        <DialogDescription>
          {order
            ? `${order.moduleName}, ${order.project.name}`
            : t("orders.managerForm.ningBarchaOchiqBuyurtmalari", { fullName: from.fullName, value: target.kind === "all" ? target.count : 0 })}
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
          <Field data-disabled={pending}>
            <FieldLabel htmlFor="order-manager-pick">
              {order ? t("common.masulMenejer") : t("common.yangiMenejer")}
            </FieldLabel>
            <ManagerPicker
              id="order-manager-pick"
              value={manager}
              onChange={setManagerValue}
              excludeId={order ? undefined : from.id}
              disabled={pending}
            />
            {order ? (
              <FieldDescription>
                {t("common.currentPerson", { fullName: from.fullName })}{from.active ? "" : ` ${t("common.leftCompanySuffix")}`}
              </FieldDescription>
            ) : null}
          </Field>
          <Field data-disabled={pending}>
            <FieldLabel htmlFor="order-manager-reason">
              {t("common.sabab")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id="order-manager-reason"
              rows={2}
              maxLength={MANAGER_REASON_MAX_LENGTH}
              placeholder={order ? t("common.masalanMijozIltimosiBilan") : t("common.masalanIshdanKetdi")}
              disabled={pending}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <FieldDescription>
              {order ? t("common.menejerTarixidaSaqlanadi") : t("orders.managerForm.harBirBuyurtmaningTarixida")}
            </FieldDescription>
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={pending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={pending || !changed}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {order ? t("common.saqlash") : t("common.otkazish")}
        </Button>
      </DialogFooter>
    </>
  );
}
