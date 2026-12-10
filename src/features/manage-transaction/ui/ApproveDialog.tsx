"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import {
  PaymentSplit,
  TransactionAmount,
  hasSplit,
  transactionQueries,
  transactionSubtitle,
  transactionTitle,
  type TransactionListItem,
} from "@/entities/transaction";
import { formatDateTime } from "@/shared/lib/format-date";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { useApproveTransaction } from "../api/transaction-mutations";
import { getTransactionError } from "../model/transaction-error";
import { useTranslations } from "next-intl";

/** Asks before approving: it can't be changed after that. Shows how the money is split. */
export function ApproveDialog({
  transaction,
  open,
  onOpenChange,
}: {
  transaction: TransactionListItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations();
  const income = transaction.type === "INCOME";
  const card = useQuery({
    ...transactionQueries.detail(transaction.id),
    enabled: open && income,
  });
  const approve = useApproveTransaction(transaction.id);
  const [failure, setFailure] = useState<string | null>(null);
  const blocked = card.data?.shareNote === "CURRENCY_MISMATCH";

  const change = (next: boolean) => {
    if (approve.isPending) return;
    setFailure(null);
    onOpenChange(next);
  };

  // Awaited here: once approved, the row (and this dialog with it) may be gone from the list.
  const confirm = async () => {
    setFailure(null);
    try {
      await approve.mutateAsync();
      toast.success(t("manageTransaction.approveDialog.tasdiqlandi"));
      onOpenChange(false);
    } catch (error) {
      setFailure(getTransactionError(t, error));
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("manageTransaction.approveDialog.tasdiqlansinmi")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("manageTransaction.approveDialog.tasdiqlangachOzgartiribYokiOchirib")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col gap-3 rounded-lg bg-muted/60 px-3.5 py-3 text-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col">
              <span className="font-medium break-words">{transactionTitle(t, transaction)}</span>
              <span className="text-muted-foreground">
                {transactionSubtitle(t, transaction)}, {formatDateTime(transaction.paidAt)}
              </span>
            </div>
            <TransactionAmount item={{ ...transaction, status: "APPROVED" }} />
          </div>
          {income && card.isPending ? <Skeleton className="h-10 w-full" aria-busy /> : null}
          {card.data && hasSplit(card.data) ? (
            <div className="border-t pt-3">
              <PaymentSplit
                split={card.data}
                currency={card.data.currency}
                orderId={card.data.order?.id ?? null}
              />
            </div>
          ) : null}
        </div>
        {failure ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={approve.isPending}>{t("common.bekorQilish")}</AlertDialogCancel>
          <Button
            disabled={approve.isPending || blocked}
            onClick={() => void confirm()}
          >
            {approve.isPending ? <Spinner data-icon="inline-start" /> : null}
            {t("common.tasdiqlash")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
