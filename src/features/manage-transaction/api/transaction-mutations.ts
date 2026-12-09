import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { linkIncome } from "@/entities/scheduled-payment";
import {
  transactionQueries,
  type EnteredType,
  type PaymentMethod,
  type PaymentStage,
  type TransactionCard,
} from "@/entities/transaction";
import { TRANSACTIONS_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";

/**
 * Body of POST /transactions/income, /expense, /payout and PATCH /transactions/:id (handoff
 * §12). Each type has its own fields; PATCH clears with `null`.
 */
export type TransactionBody = {
  orderId?: number | null;
  userId?: number;
  amount?: string;
  /** Not for income: it is the order's. */
  currency?: Currency;
  paidAt?: string;
  method?: PaymentMethod;
  stage?: PaymentStage;
  receivedById?: number | null;
  payerName?: string | null;
  receiptRef?: string | null;
  description?: string;
  note?: string | null;
  /** Only when creating: approve at once (`transactions.approve`). */
  approve?: boolean;
};

export type ReverseBody = { reason: string; amount?: string; paidAt?: string };

const post = (path: string, body?: unknown) =>
  apiClient<TransactionCard>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });

/** Any change moves lists, order summaries and balances: refresh all of them. */
function keepCard(queryClient: QueryClient, card: TransactionCard) {
  queryClient.setQueryData(transactionQueries.detail(card.id).queryKey, card);
  return queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
}

const createPaths: Record<EnteredType, string> = {
  INCOME: "/transactions/income",
  EXPENSE: "/transactions/expense",
  PAYOUT: "/transactions/payout",
};

/** Creates (`id: null`) or edits a draft. */
export function useSaveTransaction(type: EnteredType, id: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TransactionBody) =>
      id === null
        ? post(createPaths[type], body)
        : apiClient<TransactionCard>(`/transactions/${id}`, {
            method: "PATCH",
            body: JSON.stringify(body),
          }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Needs `transactions.approve`. It can't be changed after that. */
export function useApproveTransaction(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => post(`/transactions/${id}/approve`),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Needs `transactions.reverse`; answers with the reversal. */
export function useReverseTransaction(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ReverseBody) => post(`/transactions/${id}/reverse`, body),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Archive or restore a draft, or delete an archived one for good. */
export type DraftAction = "archive" | "restore" | "delete";

/** Not tied to a component: also works from a row that disappears once the list reloads. */
export async function performDraftAction(
  queryClient: QueryClient,
  id: number,
  action: DraftAction,
): Promise<void> {
  const detailKey = transactionQueries.detail(id).queryKey;
  if (action === "archive") {
    await apiClient<void>(`/transactions/${id}`, { method: "DELETE" });
  } else if (action === "restore") {
    const card = await post(`/transactions/${id}/restore`);
    queryClient.setQueryData(detailKey, card);
  } else {
    await apiClient<void>(`/transactions/${id}/permanent`, { method: "DELETE" });
    queryClient.removeQueries({ queryKey: detailKey });
  }
  await queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
}

/**
 * Links a saved income to a planned payment of its order (`null` unlinks). Not tied to a
 * component: "Qayta bogʻlash" on a toast still works once the form is gone.
 */
export async function linkToPlanned(
  queryClient: QueryClient,
  transactionId: number,
  scheduledPaymentId: number | null,
): Promise<void> {
  try {
    await linkIncome(transactionId, scheduledPaymentId);
  } finally {
    await queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
  }
}
