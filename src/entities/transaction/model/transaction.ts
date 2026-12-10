import { hasPermission } from "@/shared/auth";
import { formatMoney, negateMoney, type Currency } from "@/shared/lib/money";
import {
  fixedShareModeLabels,
  type FixedShareMode,
  type ShareWarning,
} from "@/entities/share/@x/transaction";
import type { Translator } from "@/shared/i18n";

/** Handoff §12. The three types people enter; a REVERSAL undoes an approved one. */
export const ENTERED_TYPES = ["INCOME", "EXPENSE", "PAYOUT"] as const;
export type EnteredType = (typeof ENTERED_TYPES)[number];
export const TRANSACTION_TYPES = [...ENTERED_TYPES, "REVERSAL"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

/** A draft can change; an approved one never does. */
export type TransactionStatus = "DRAFT" | "APPROVED";

export const PAYMENT_METHODS = [
  "CASH",
  "UZCARD",
  "HUMO",
  "VISA",
  "BANK_TRANSFER",
  "CLICK",
  "PAYME",
  "OTHER",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STAGES = ["FIRST", "INTERIM", "FINAL", "FULL"] as const;
export type PaymentStage = (typeof PAYMENT_STAGES)[number];

export const transactionTypeLabels = (t: Translator): Record<TransactionType, string> => ({
  INCOME: t("transaction.type.INCOME"),
  EXPENSE: t("transaction.type.EXPENSE"),
  PAYOUT: t("transaction.type.PAYOUT"),
  REVERSAL: t("transaction.type.REVERSAL"),
});

export const transactionStatusLabels = (t: Translator): Record<TransactionStatus, string> => ({
  DRAFT: t("transaction.status.DRAFT"),
  APPROVED: t("transaction.status.APPROVED"),
});

export const paymentMethodLabels = (t: Translator): Record<PaymentMethod, string> => ({
  CASH: t("transaction.paymentMethod.CASH"),
  UZCARD: t("transaction.paymentMethod.UZCARD"),
  HUMO: t("transaction.paymentMethod.HUMO"),
  VISA: t("transaction.paymentMethod.VISA"),
  BANK_TRANSFER: t("transaction.paymentMethod.BANK_TRANSFER"),
  CLICK: t("transaction.paymentMethod.CLICK"),
  PAYME: t("transaction.paymentMethod.PAYME"),
  OTHER: t("transaction.paymentMethod.OTHER"),
});

export const paymentStageLabels = (t: Translator): Record<PaymentStage, string> => ({
  FIRST: t("transaction.paymentStage.FIRST"),
  INTERIM: t("transaction.paymentStage.INTERIM"),
  FINAL: t("transaction.paymentStage.FINAL"),
  FULL: t("transaction.paymentStage.FULL"),
});

/** An employee a transaction names; `active: false` = left or archived. */
export type TransactionPerson = { id: number; fullName: string; active: boolean };

/** One row of GET /transactions. */
export type TransactionListItem = {
  id: number;
  type: TransactionType;
  status: TransactionStatus;
  /** Whole units of `currency`; negative on a reversal. */
  amount: string;
  currency: Currency;
  /** When the money moved (`createdAt`: when it was entered). */
  paidAt: string;
  /** Null only on a reversal. */
  method: PaymentMethod | null;
  /** Income only. */
  stage: PaymentStage | null;
  order: {
    id: number;
    moduleName: string;
    client: { id: number; name: string; archivedAt: string | null };
    project: { id: number; name: string; archivedAt: string | null };
    archivedAt: string | null;
  } | null;
  /** Payout (and its reversal): who was paid. */
  user: TransactionPerson | null;
  /** Income: who took the money. */
  receivedBy: TransactionPerson | null;
  payerName: string | null;
  receiptRef: string | null;
  /** Expense: what for. */
  description: string | null;
  /** Reversal: what it undoes, and why. */
  reversed: { id: number; type: EnteredType } | null;
  reason: string | null;
  approvedAt: string | null;
  createdAt: string;
  /** Drafts only. */
  archivedAt: string | null;
};

/** One part of a payment's split. The user only gets the rows they may see. */
export type ShareRow = {
  recipient: "MANAGER" | "COMPANY";
  /** Null on the company's row. */
  user: TransactionPerson | null;
  /** Negative on a reversal. */
  amount: string;
  source: "ORDER" | "EMPLOYEE" | null;
  kind: "PERCENT" | "FIXED" | null;
  percent: string | null;
  fixedAmount: string | null;
  fixedMode: FixedShareMode | null;
};

/** Why a payment has no manager row. */
export type ShareNote = "NO_SHARE" | "CURRENCY_MISMATCH" | "FIXED_PAID";

export type PaymentSplit = {
  shares: ShareRow[];
  shareNote: ShareNote | null;
  shareWarning: ShareWarning | null;
};

/** A user may be deleted: their name is gone then. */
type Author = { id: number; fullName: string | null } | null;

/** GET /transactions/:id, and the answer of every write. */
export type TransactionCard = TransactionListItem &
  PaymentSplit & {
    note: string | null;
    approvedBy: Author;
    createdBy: Author;
    updatedAt: string;
    /** Oldest first. */
    reversals: { id: number; amount: string; paidAt: string }[];
    /** What can still be reversed; null on drafts and reversals. */
    leftToReverse: string | null;
  };

/** GET /orders/:id/payment-summary. */
export type PaymentSummary = {
  orderId: number;
  currency: Currency;
  agreedAmount: string;
  /** Approved income minus what was reversed. */
  paid: string;
  /** Negative when the client paid more than agreed. */
  owed: string;
  paymentsCount: number;
  draftsCount: number;
};

/**
 * The amount as it changed the company's money: income comes in (+), expenses and payouts go
 * out (−), a reversal goes the other way.
 */
export function cashFlow(
  item: Pick<TransactionListItem, "type" | "amount"> & { reversed: { type: TransactionType } | null },
): string {
  if (item.type === "INCOME") return item.amount;
  if (item.type === "REVERSAL") {
    // Already negative: money back to the client. Undoing a cost brings the money back.
    return item.reversed?.type === "INCOME" ? item.amount : negateMoney(item.amount);
  }
  return negateMoney(item.amount);
}

/** What the transaction is about: the order, what was bought, or who was paid. */
export function transactionTitle(t: Translator, item: TransactionListItem): string {
  if (item.description) return item.description;
  if (item.user) return item.user.fullName;
  if (item.order) return item.order.moduleName;
  return item.reversed ? transactionTypeLabels(t)[item.reversed.type] : transactionTypeLabels(t)[item.type];
}

/** Under the title: "Kirim, Sharq Savdo", "Qaytarish: ortiqcha toʻlangan". */
export function transactionSubtitle(t: Translator, item: TransactionListItem): string {
  const label = transactionTypeLabels(t)[item.type];
  switch (item.type) {
    case "INCOME":
      return item.order ? `${label}, ${item.order.client.name}` : label;
    case "EXPENSE":
      return item.order ? t("transaction.transaction.uchun", { label, moduleName: item.order.moduleName }) : label;
    case "PAYOUT":
      return label;
    case "REVERSAL":
      return item.reason ? `${label}: ${item.reason}` : label;
  }
}

/** How a manager's share was worked out: "10%", "1 000 000 UZS, har toʻlovdan oz-ozdan". */
export function shareBasis(t: Translator, 
  row: Pick<ShareRow, "kind" | "percent" | "fixedAmount" | "fixedMode">,
  currency: Currency,
): string | null {
  if (row.kind === "PERCENT" && row.percent) return `${row.percent}%`;
  if (row.kind === "FIXED" && row.fixedAmount) {
    const mode = fixedShareModeLabels(t)[row.fixedMode ?? "PROPORTIONAL"];
    return `${formatMoney(row.fixedAmount, currency)}, ${mode.charAt(0).toLowerCase()}${mode.slice(1)}`;
  }
  return null;
}

/** What the user may do with it now (UX only; the backend checks every write). */
export function transactionAccess(item: TransactionListItem, permissions: readonly string[]) {
  const can = (action: string) => hasPermission(permissions, `transactions.${action}`);
  const draft = item.status === "DRAFT";
  const archived = !!item.archivedAt;
  return {
    canEdit:
      draft && !archived && can("update") && (item.type !== "PAYOUT" || can("payout")),
    canApprove: draft && !archived && can("approve"),
    /** The card also says how much is left to reverse. */
    canReverse: !draft && item.type !== "REVERSAL" && can("reverse"),
    canArchive: draft && !archived && can("archive"),
    canRestore: archived && can("archive"),
    canDelete: archived && can("hard_delete"),
  };
}
