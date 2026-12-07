import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { TRANSACTIONS_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";
import type { ShareRow } from "@/entities/transaction";

/** One currency of an employee's money (handoff §12); currencies are never added together. */
export type Balance = {
  currency: Currency;
  /** From approved payments, reversals included. */
  earned: string;
  paidOut: string;
  /** earned − paidOut; negative = paid in advance. */
  balance: string;
};

export type EmployeeEarnings = {
  user: { id: number; fullName: string; active: boolean };
  /** Only currencies with activity. */
  balances: Balance[];
};

export type EarningEntry = {
  kind: "SHARE" | "SHARE_REVERSAL" | "PAYOUT" | "PAYOUT_REVERSAL";
  transactionId: number;
  paidAt: string;
  /** Negative for the reversals. */
  amount: string;
  currency: Currency;
  order: { id: number; moduleName: string; client: { id: number; name: string } } | null;
  /** Shares only: how it was worked out. */
  basis: Pick<ShareRow, "kind" | "percent" | "fixedAmount" | "fixedMode"> | null;
  reversedId: number | null;
};

type Page<T> = { items: T[]; total: number; page: number; pageSize: number };

export const EARNINGS_PAGE_SIZE = 20;

export type EntryFilters = {
  currency: Currency | null;
  /** YYYY-MM-DD in Tashkent, both included; "" for none. */
  from: string;
  to: string;
  page: number;
};

/** Under the transactions key: every approval, payout and reversal moves balances. */
const ROOT = [...TRANSACTIONS_QUERY_KEY, "earnings"] as const;

export const earningQueries = {
  /** Needs `earnings.read.all`: everyone with a share or a payout, by name. */
  list: (page: number) =>
    queryOptions({
      queryKey: [...ROOT, "list", page],
      queryFn: () =>
        apiClient<Page<EmployeeEarnings>>(`/earnings?page=${page}&pageSize=${EARNINGS_PAGE_SIZE}`),
      placeholderData: keepPreviousData,
    }),
  /** Own-scope users may only ask for themselves. */
  employee: (userId: number) =>
    queryOptions({
      queryKey: [...ROOT, "employee", userId],
      queryFn: () => apiClient<EmployeeEarnings>(`/earnings/${userId}`),
    }),
  entries: (userId: number, filters: EntryFilters) =>
    queryOptions({
      queryKey: [...ROOT, "entries", userId, filters],
      queryFn: () => {
        const query = new URLSearchParams({
          page: String(filters.page),
          pageSize: String(EARNINGS_PAGE_SIZE),
        });
        if (filters.currency) query.set("currency", filters.currency);
        if (filters.from) query.set("from", filters.from);
        if (filters.to) query.set("to", filters.to);
        return apiClient<Page<EarningEntry>>(`/earnings/${userId}/entries?${query}`);
      },
      placeholderData: keepPreviousData,
    }),
};
