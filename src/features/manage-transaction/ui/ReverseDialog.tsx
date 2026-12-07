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

const effects: Record<EnteredType, string> = {
  INCOME: "Menejerning ulushi ham qayta hisoblanadi.",
  EXPENSE: "Xarajat shu summaga kamayadi.",
  PAYOUT: "Pul xodimning balansiga qaytadi.",
};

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
    if (!MONEY_PATTERN.test(amount)) problems.amount = "Summani kiriting";
    else if (compareMoney(amount, left) > 0) {
      problems.amount = `Koʻpi bilan ${formatMoney(left, transaction.currency)}`;
    }
    if (!reason.trim()) problems.reason = "Sababni yozing";
    const paidAt = when.touched ? checkPaidAt(when.date, when.time) : null;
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
      toast.success("Qaytarildi");
      onDone();
    } catch (error) {
      setFailure(getTransactionError(error));
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Qaytarish</DialogTitle>
        <DialogDescription>
          Tasdiqlangan yozuv oʻchmaydi: yoniga qaytarish yoziladi.{" "}
          {transaction.type === "REVERSAL" ? null : effects[transaction.type]}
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
              Qancha qaytariladi, {transaction.currency}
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
                Qaytarish mumkin: {formatMoney(left, transaction.currency)}
              </FieldDescription>
            )}
          </Field>
          <Field data-invalid={!!errors.reason} data-disabled={busy}>
            <FieldLabel htmlFor={`${formId}-reason`}>Sabab</FieldLabel>
            <Textarea
              id={`${formId}-reason`}
              rows={2}
              maxLength={REASON_MAX_LENGTH}
              placeholder="Masalan: summa xato kiritilgan"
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
            <FieldLabel htmlFor={`${formId}-date`}>Pul qaytgan vaqt</FieldLabel>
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
            Bekor qilish
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} variant="destructive" disabled={busy}>
          {busy ? <Spinner data-icon="inline-start" /> : null}
          Qaytarish
        </Button>
      </DialogFooter>
    </>
  );
}
