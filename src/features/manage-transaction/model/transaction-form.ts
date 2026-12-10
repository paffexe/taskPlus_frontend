import type { PickedEmployee } from "@/entities/employee";
import type { PickedOrder } from "@/entities/order";
import type {
  EnteredType,
  PaymentMethod,
  PaymentStage,
  TransactionCard,
} from "@/entities/transaction";
import { fromDateAndTime, toDateAndTime } from "@/shared/lib/format-date";
import { MONEY_PATTERN, type Currency } from "@/shared/lib/money";
import type { TransactionBody } from "../api/transaction-mutations";
import type { Translator } from "@/shared/i18n";

/** Backend limits (handoff §12). */
export const PAYER_MAX_LENGTH = 150;
export const RECEIPT_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 500;
export const REASON_MAX_LENGTH = 500;
export const NOTE_MAX_LENGTH = 2000;
/** The backend lets a device clock run this much fast. */
const CLOCK_SKEW_MS = 5 * 60_000;

/** One form for the three types; each uses its own fields. */
export type TransactionFormValues = {
  /** Income: required. Expense: optional. */
  order: PickedOrder | null;
  /** Payout: who is paid. */
  user: PickedEmployee | null;
  /** Expense: what for. */
  description: string;
  /** Digits only. */
  amount: string;
  /** Income takes the order's instead. */
  currency: Currency;
  /** Tashkent's "YYYY-MM-DD" and "HH:mm". */
  date: string;
  time: string;
  method: PaymentMethod | "";
  /** Income; "" = as the backend decides. */
  stage: PaymentStage | "";
  /** Income; null when creating = whoever enters it. */
  receivedBy: PickedEmployee | null;
  payerName: string;
  receiptRef: string;
  note: string;
};

export type TransactionFormErrors = Partial<
  Record<"order" | "user" | "description" | "amount" | "paidAt" | "method", string>
>;

export function newTransactionValues(preset: {
  order?: PickedOrder | null;
  user?: PickedEmployee | null;
  currency?: Currency;
}): TransactionFormValues {
  return {
    order: preset.order ?? null,
    user: preset.user ?? null,
    description: "",
    amount: "",
    currency: preset.currency ?? preset.order?.currency ?? "UZS",
    ...toDateAndTime(new Date()),
    method: "",
    stage: "",
    receivedBy: null,
    payerName: "",
    receiptRef: "",
    note: "",
  };
}

export function toTransactionValues(card: TransactionCard): TransactionFormValues {
  return {
    order: card.order
      ? {
          id: card.order.id,
          moduleName: card.order.moduleName,
          client: card.order.client,
          currency: card.type === "INCOME" ? card.currency : undefined,
        }
      : null,
    user: card.user,
    description: card.description ?? "",
    amount: card.amount,
    currency: card.currency,
    ...toDateAndTime(card.paidAt),
    method: card.method ?? "",
    stage: card.stage ?? "",
    receivedBy: card.receivedBy,
    payerName: card.payerName ?? "",
    receiptRef: card.receiptRef ?? "",
    note: card.note ?? "",
  };
}

/** A date and time that isn't in the future; null when fine. */
export function checkPaidAt(t: Translator, date: string, time: string): string | null {
  if (!date || !/^\d{2}:\d{2}$/.test(time)) return t("manageTransaction.transactionForm.sanaVaVaqtniKiriting");
  if (new Date(fromDateAndTime(date, time)).getTime() > Date.now() + CLOCK_SKEW_MS) {
    return t("manageTransaction.transactionForm.sanaKelajakdaBolmasin");
  }
  return null;
}

export function checkTransactionForm(t: Translator, 
  type: EnteredType,
  values: TransactionFormValues,
): TransactionFormErrors {
  const errors: TransactionFormErrors = {};
  if (type === "INCOME" && !values.order) errors.order = t("manageTransaction.transactionForm.buyurtmaniTanlang");
  if (type === "PAYOUT" && !values.user) errors.user = t("manageTransaction.transactionForm.xodimniTanlang");
  if (type === "EXPENSE" && !values.description.trim()) {
    errors.description = t("manageTransaction.transactionForm.nimagaSarflanganiniYozing");
  }
  if (!MONEY_PATTERN.test(values.amount)) errors.amount = t("manageTransaction.transactionForm.summaniKiriting");
  if (!values.method) errors.method = t("manageTransaction.transactionForm.tolovUsuliniTanlang");
  const paidAt = checkPaidAt(t, values.date, values.time);
  if (paidAt) errors.paidAt = paidAt;
  return errors;
}

/** POST body: checked values, without the empty optional fields. */
export function toCreateBody(
  type: EnteredType,
  values: TransactionFormValues,
  approve: boolean,
): TransactionBody {
  const body: TransactionBody = {
    amount: values.amount,
    paidAt: fromDateAndTime(values.date, values.time),
  };
  if (values.method) body.method = values.method;
  if (type !== "INCOME") body.currency = values.currency;
  if (type !== "PAYOUT" && values.order) body.orderId = values.order.id;
  if (type === "PAYOUT" && values.user) body.userId = values.user.id;
  if (type === "EXPENSE") body.description = values.description.trim();
  if (type === "INCOME") {
    if (values.stage) body.stage = values.stage;
    if (values.receivedBy) body.receivedById = values.receivedBy.id;
    if (values.payerName.trim()) body.payerName = values.payerName.trim();
  }
  if (values.receiptRef.trim()) body.receiptRef = values.receiptRef.trim();
  if (values.note.trim()) body.note = values.note.trim();
  if (approve) body.approve = true;
  return body;
}

/**
 * PATCH body: only what changed (`null` clears). An empty one is still worth sending: saving
 * an income takes its order's current currency.
 */
export function toUpdateBody(
  type: EnteredType,
  values: TransactionFormValues,
  card: TransactionCard,
): TransactionBody {
  const before = toTransactionValues(card);
  const body: TransactionBody = {};
  if (values.amount !== before.amount) body.amount = values.amount;
  // Compared by the minute the form shows, so untouched seconds stay.
  if (values.date !== before.date || values.time !== before.time) {
    body.paidAt = fromDateAndTime(values.date, values.time);
  }
  if (values.method && values.method !== before.method) body.method = values.method;
  if (type !== "INCOME" && values.currency !== before.currency) body.currency = values.currency;
  if (type !== "PAYOUT" && values.order?.id !== before.order?.id) {
    body.orderId = values.order?.id ?? null;
  }
  if (type === "PAYOUT" && values.user && values.user.id !== before.user?.id) {
    body.userId = values.user.id;
  }
  if (type === "EXPENSE" && values.description.trim() !== before.description) {
    body.description = values.description.trim();
  }
  if (type === "INCOME") {
    if (values.stage && values.stage !== before.stage) body.stage = values.stage;
    if (values.receivedBy?.id !== before.receivedBy?.id) {
      body.receivedById = values.receivedBy?.id ?? null;
    }
    if (values.payerName.trim() !== before.payerName) body.payerName = values.payerName.trim() || null;
  }
  if (values.receiptRef.trim() !== before.receiptRef) body.receiptRef = values.receiptRef.trim() || null;
  if (values.note.trim() !== before.note) body.note = values.note.trim() || null;
  return body;
}
