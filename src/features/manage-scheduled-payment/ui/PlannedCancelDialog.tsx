"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { plannedTitle, type PlannedListItem } from "@/entities/scheduled-payment";
import { formatMoney } from "@/shared/lib/money";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useCancelPlanned } from "../api/schedule-mutations";
import { REASON_MAX_LENGTH } from "../model/planned-form";
import { getScheduleError } from "../model/schedule-error";
import { useTranslations } from "next-intl";

/** Cancels a planned payment by hand; it needs a reason, and can be reopened later. */
export function PlannedCancelDialog({
  item,
  open,
  onOpenChange,
}: {
  item: PlannedListItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <CancelForm
          key={formKey}
          item={item}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function CancelForm({
  item,
  onBusyChange,
  onDone,
}: {
  item: PlannedListItem;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const formId = useId();
  const cancel = useCancelPlanned(item.id);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const why = reason.trim();
    setReasonError(why ? null : t("common.sababiniYozing"));
    setFailure(null);
    if (!why) return;
    onBusyChange(true);
    try {
      await cancel.mutateAsync({ reason: why });
      toast.success(t("manageScheduledPayment.cancelForm.rejadagiTolovBekorQilindi"));
      onDone();
    } catch (error) {
      setFailure(getScheduleError(t, error));
    } finally {
      onBusyChange(false);
    }
  };

  const paidSomething = item.paid !== "0" || item.awaitingApproval !== "0";
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("manageScheduledPayment.cancelForm.rejadagiTolovBekorQilinsinmi")}</DialogTitle>
        <DialogDescription>
          {t("manageScheduledPayment.cancelForm.endiKutilmaydiVaRejalashtirilgan", { value: plannedTitle(t, item), amount: formatMoney(item.amount, item.currency) })}{paidSomething ? ` ${t("manageScheduledPayment.cancelForm.paymentsKept")}` : ""}{" "}
          {t("manageScheduledPayment.cancelForm.keyinQaytaOchishMumkin")}
        </DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          {failure ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          ) : null}
          <Field data-invalid={!!reasonError} data-disabled={cancel.isPending}>
            <FieldLabel htmlFor={`${formId}-reason`}>{t("common.sabab")}</FieldLabel>
            <Textarea
              id={`${formId}-reason`}
              rows={3}
              autoFocus
              maxLength={REASON_MAX_LENGTH}
              placeholder={t("manageScheduledPayment.cancelForm.masalanMijozBilanBu")}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError(null);
              }}
              disabled={cancel.isPending}
              aria-invalid={!!reasonError}
            />
            {reasonError ? (
              <FieldError>{reasonError}</FieldError>
            ) : (
              <FieldDescription>{t("manageScheduledPayment.cancelForm.rejadagiTolovSahifasidaKorinadi")}</FieldDescription>
            )}
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        {/* Not "Bekor qilish": here that means cancelling the planned payment. */}
        <DialogClose asChild>
          <Button variant="outline" disabled={cancel.isPending}>
            {t("common.ortga")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} variant="destructive" disabled={cancel.isPending}>
          {cancel.isPending ? <Spinner data-icon="inline-start" /> : null}
          {t("common.bekorQilish")}
        </Button>
      </DialogFooter>
    </>
  );
}
