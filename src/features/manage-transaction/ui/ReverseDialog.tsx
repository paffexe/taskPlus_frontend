"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import type { EnteredType, TransactionCard } from "@/entities/transaction";
import { fromDateAndTime, toDateAndTime } from "@/shared/lib/format-date";
import { MONEY_PATTERN, compareMoney, formatMoney } from "@/shared/lib/money";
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
import { MoneyInput } from "@/shared/ui/money-input";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useReverseTransaction } from "../api/transaction-mutations";
import { getTransactionError } from "../model/transaction-error";
import { REASON_MAX_LENGTH, checkPaidAt } from "../model/transaction-form";
import { DateTimeInput } from "./TransactionFormDialog";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const effects = (t: Translator): Record<EnteredType, string> => ({
  INCOME: t("manageTransaction.effects.INCOME"),
  EXPENSE: t("manageTransaction.effects.EXPENSE"),
  PAYOUT: t("manageTransaction.effects.PAYOUT"),
});

/** Undoes all or part of an approved transaction (`transactions.reverse`). */
export function ReverseDialog({
  transaction,
  open,
  onOpenChange,
}: {
  transaction: TransactionCard;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <ReverseForm
          key={formKey}
          transaction={transaction}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ReverseForm({
  transaction,
  onBusyChange,
  onDone,
}: {
  transaction: TransactionCard;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const formId = useId();
  const left = transaction.leftToReverse ?? "0";
  const [amount, setAmount] = useState(left);
  const [reason, setReason] = useState("");
  const [when, setWhen] = useState(() => ({ ...toDateAndTime(new Date()), touched: false }));
  const [errors, setErrors] = useState<{ amount?: string; reason?: string; paidAt?: string }>({});
  const [failure, setFailure] = useState<string | null>(null);
  const reverse = useReverseTransaction(transaction.id);
  const busy = reverse.isPending;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problems: typeof errors = {};
    if (!MONEY_PATTERN.test(amount)) problems.amount = t("common.summaniKiriting");
    else if (compareMoney(amount, left) > 0) {
      problems.amount = t("manageTransaction.reverseForm.kopiBilan", { left: formatMoney(left, transaction.currency) });
    }
    if (!reason.trim()) problems.reason = t("manageTransaction.reverseForm.sababniYozing");
    const paidAt = when.touched ? checkPaidAt(t, when.date, when.time) : null;
    if (paidAt) problems.paidAt = paidAt;
    setErrors(problems);
    setFailure(null);
    if (Object.keys(problems).length > 0) return;
    onBusyChange(true);
    try {
      await reverse.mutateAsync({
        reason: reason.trim(),
        amount,
        // Not touched: the backend's own "now".
        paidAt: when.touched ? fromDateAndTime(when.date, when.time) : undefined,
      });
      toast.success(t("manageTransaction.reverseForm.qaytarildi"));
      onDone();
    } catch (error) {
      setFailure(getTransactionError(t, error));
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("common.qaytarish")}</DialogTitle>
        <DialogDescription>
          {t("manageTransaction.reverseForm.intro")}{" "}
          {transaction.type === "REVERSAL" ? null : effects(t)[transaction.type]}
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
          <Field data-invalid={!!errors.amount} data-disabled={busy}>
            <FieldLabel htmlFor={`${formId}-amount`}>
              {t("manageTransaction.reverseForm.qanchaQaytariladi", { currency: transaction.currency })}
            </FieldLabel>
            <MoneyInput
              id={`${formId}-amount`}
              value={amount}
              onChange={(next) => {
                setAmount(next);
                setErrors({});
              }}
              className="tabular-nums"
              disabled={busy}
              aria-invalid={!!errors.amount}
            />
            {errors.amount ? (
              <FieldError>{errors.amount}</FieldError>
            ) : (
              <FieldDescription className="tabular-nums">
                {t("manageTransaction.reverseForm.qaytarishMumkin", { left: formatMoney(left, transaction.currency) })}
              </FieldDescription>
            )}
          </Field>
          <Field data-invalid={!!errors.reason} data-disabled={busy}>
            <FieldLabel htmlFor={`${formId}-reason`}>{t("common.sabab")}</FieldLabel>
            <Textarea
              id={`${formId}-reason`}
              rows={2}
              maxLength={REASON_MAX_LENGTH}
              placeholder={t("manageTransaction.reverseForm.masalanSummaXatoKiritilgan")}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setErrors({});
              }}
              disabled={busy}
              aria-invalid={!!errors.reason}
            />
            {errors.reason ? <FieldError>{errors.reason}</FieldError> : null}
          </Field>
          <Field data-invalid={!!errors.paidAt} data-disabled={busy}>
            <FieldLabel htmlFor={`${formId}-date`}>{t("manageTransaction.reverseForm.pulQaytganVaqt")}</FieldLabel>
            <DateTimeInput
              id={`${formId}-date`}
              date={when.date}
              time={when.time}
              onChange={(patch) => {
                setWhen((current) => ({ ...current, ...patch, touched: true }));
                setErrors({});
              }}
              disabled={busy}
              invalid={!!errors.paidAt}
            />
            {errors.paidAt ? <FieldError>{errors.paidAt}</FieldError> : null}
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={busy}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} variant="destructive" disabled={busy}>
          {busy ? <Spinner data-icon="inline-start" /> : null}
          {t("common.qaytarish")}
        </Button>
      </DialogFooter>
    </>
  );
}
