import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { TRANSACTIONS_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";
import type { SortState } from "@/shared/lib/sorting";
import type {
  PaymentSplit,
  PaymentSummary,
  TransactionCard,
  TransactionListItem,
  TransactionStatus,
  TransactionType,
} from "../model/transaction";

export type TransactionSortField = "id" | "createdAt" | "paidAt" | "amount";

/** `?…` of GET /transactions. */
export type TransactionListParams = {
  search?: string;
  type?: TransactionType | null;
  status?: TransactionStatus | null;
  orderId?: number;
  currency?: Currency | null;
  /** YYYY-MM-DD in Tashkent, both included; "" for none. */
  paidFrom?: string;
  paidTo?: string;
  /** Archived ones are always drafts. */
  archived?: boolean;
  sort: SortState<TransactionSortField>;
  page: number;
  pageSize: number;
};

export type TransactionPage = {
  items: TransactionListItem[];
  total: number;
  page: number;
  pageSize: number;
};

/** The most rows the backend gives at once. */
export const MAX_PAGE_SIZE = 100;

function getTransactions(params: TransactionListParams) {
  const query = new URLSearchParams({
    archived: params.archived ? "true" : "false",
    sort: params.sort.field,
    order: params.sort.order,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.search) query.set("search", params.search);
  if (params.type) query.set("type", params.type);
  if (params.status) query.set("status", params.status);
  if (params.orderId) query.set("orderId", String(params.orderId));
  if (params.currency) query.set("currency", params.currency);
  if (params.paidFrom) query.set("paidFrom", params.paidFrom);
  if (params.paidTo) query.set("paidTo", params.paidTo);
  return apiClient<TransactionPage>(`/transactions?${query}`);
}

export const transactionQueries = {
  list: (params: TransactionListParams) =>
    queryOptions({
      queryKey: [...TRANSACTIONS_QUERY_KEY, "list", params],
      queryFn: () => getTransactions(params),
      placeholderData: keepPreviousData,
    }),
  /** How many drafts wait for approval. */
  draftCount: () =>
    queryOptions({
      queryKey: [...TRANSACTIONS_QUERY_KEY, "draft-count"],
      queryFn: async () => {
        const page = await getTransactions({
          status: "DRAFT",
          sort: { field: "id", order: "asc" },
          page: 1,
          pageSize: 1,
        });
        return page.total;
      },
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...TRANSACTIONS_QUERY_KEY, "detail", id],
      queryFn: () => apiClient<TransactionCard>(`/transactions/${id}`),
    }),
  /** How a new payment would be split; nothing is saved. Needs `transactions.create`. */
  preview: (orderId: number, amount: string) =>
    queryOptions({
      queryKey: [...TRANSACTIONS_QUERY_KEY, "preview", orderId, amount],
      queryFn: () =>
        apiClient<PaymentSplit & { currency: Currency }>("/transactions/income/preview", {
          method: "POST",
          body: JSON.stringify({ orderId, amount }),
        }),
    }),
  /** Paid and owed. Needs `orders.read_amounts`. */
  orderSummary: (orderId: number) =>
    queryOptions({
      queryKey: [...TRANSACTIONS_QUERY_KEY, "order-summary", orderId],
      queryFn: () => apiClient<PaymentSummary>(`/orders/${orderId}/payment-summary`),
    }),
};
