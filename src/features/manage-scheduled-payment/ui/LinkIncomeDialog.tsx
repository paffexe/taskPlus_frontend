"use client";

import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import {
  ScheduleStatusBadge,
  dueText,
  linkedItemOf,
  plannedTitle,
  type LinkedIncome,
  type OrderSchedule,
} from "@/entities/scheduled-payment";
import { formatDateOnly, formatDateTime } from "@/shared/lib/format-date";
import { formatMoney, groupDigits } from "@/shared/lib/money";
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
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Spinner } from "@/shared/ui/spinner";
import { useLinkIncome } from "../api/schedule-mutations";
import { getScheduleError } from "../model/schedule-error";
import { useTranslations } from "next-intl";

const NONE = "none";

/** Picks which planned payment an income paid, moves it to another one, or unlinks it. */
export function LinkIncomeDialog({
  income,
  schedule,
  open,
  onOpenChange,
}: {
  /** `null` while closed. */
  income: LinkedIncome | null;
  schedule: OrderSchedule;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  // Keeps the income while the dialog fades out.
  const [shown, setShown] = useState(income);
  if (income && income !== shown) setShown(income);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        {shown ? (
          <LinkForm
            key={formKey}
            income={shown}
            schedule={schedule}
            onBusyChange={setBusy}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function LinkForm({
  income,
  schedule,
  onBusyChange,
  onDone,
}: {
  income: LinkedIncome;
  schedule: OrderSchedule;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const link = useLinkIncome();
  const current = linkedItemOf(schedule, income.transactionId);
  // Cancelled by hand can't take money; the one it already has stays as a choice.
  const choices = schedule.items.filter(
    (item) => item.cancelledAt === null || item.id === current?.id,
  );
  const [picked, setPicked] = useState<string>(() => {
    const first = current ?? choices.find((item) => item.left !== "0") ?? choices[0];
    return first ? String(first.id) : NONE;
  });
  const [failure, setFailure] = useState<string | null>(null);

  const submit = async () => {
    const target = picked === NONE ? null : Number(picked);
    if (target === (current?.id ?? null)) {
      onDone();
      return;
    }
    setFailure(null);
    onBusyChange(true);
    try {
      await link.mutateAsync({ transactionId: income.transactionId, scheduledPaymentId: target });
      toast.success(target === null ? t("manageScheduledPayment.linkForm.tolovRejadanAjratildi") : t("manageScheduledPayment.linkForm.tolovRejagaBoglandi"));
      onDone();
    } catch (error) {
      setFailure(getScheduleError(t, error));
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("manageScheduledPayment.linkForm.qaysiRejadagiTolovUchun")}</DialogTitle>
        <DialogDescription className="tabular-nums">
          {formatMoney(income.amount, schedule.currency)}, {formatDateTime(income.paidAt)}
          {income.status === "DRAFT" ? ` ${t("manageScheduledPayment.linkForm.draftNote")}` : ""}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-3">
        {failure ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        ) : null}
        {choices.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("manageScheduledPayment.linkForm.buBuyurtmadaRejadagiTolov")}
          </p>
        ) : (
          <RadioGroup
            value={picked}
            onValueChange={setPicked}
            disabled={link.isPending}
            className="gap-2"
            aria-label={t("manageScheduledPayment.linkForm.rejadagiTolovlar")}
          >
            {choices.map((item) => (
              <label
                key={item.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary"
              >
                <RadioGroupItem value={String(item.id)} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{plannedTitle(t, item)}</span>
                    <ScheduleStatusBadge status={item.status} />
                  </span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {formatMoney(item.amount, item.currency)} · {item.dueOn ? formatDateOnly(item.dueOn) : dueText(t, item.due)}
                    {item.left !== "0"
                      ? ` · ${t("manageScheduledPayment.linkForm.left", { amount: groupDigits(item.left) })}`
                      : ""}
                  </span>
                </span>
              </label>
            ))}
            {current ? (
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary">
                <RadioGroupItem value={NONE} />
                {t("manageScheduledPayment.linkForm.hechQaysiBirigaBoglanmagan")}
              </label>
            ) : null}
          </RadioGroup>
        )}
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={link.isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button onClick={() => void submit()} disabled={link.isPending || choices.length === 0}>
          {link.isPending ? <Spinner data-icon="inline-start" /> : null}
          {t("common.saqlash")}
        </Button>
      </DialogFooter>
    </>
  );
}
