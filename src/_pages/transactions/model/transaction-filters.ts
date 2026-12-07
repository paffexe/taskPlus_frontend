import {
  TRANSACTION_TYPES,
  type TransactionListParams,
  type TransactionSortField,
  type TransactionType,
} from "@/entities/transaction";
import { CURRENCIES, type Currency } from "@/shared/lib/money";
import { parseSort, writeSort, type SortState } from "@/shared/lib/sorting";

export const TRANSACTION_SORT_FIELDS = [
  "id",
  "paidAt",
  "amount",
] as const satisfies readonly TransactionSortField[];
/** The latest money first. */
export const DEFAULT_TRANSACTION_SORT: SortState<TransactionSortField> = {
  field: "paidAt",
  order: "desc",
};
export const TRANSACTIONS_PAGE_SIZE = 20;

/** One choice for the status and the archive: only drafts are archived. */
export const STATE_FILTERS = ["all", "draft", "approved", "archived"] as const;
export type StateFilter = (typeof STATE_FILTERS)[number];

/** List filters, kept in the URL so they survive reloads and can be linked to. */
export type TransactionFilters = {
  /** Payer, receipt number, description or note. */
  search: string;
  type: TransactionType | null;
  state: StateFilter;
  currency: Currency | null;
  /** YYYY-MM-DD, both included; "" for none. */
  from: string;
  to: string;
  sort: SortState<TransactionSortField>;
  page: number;
};

export const defaultTransactionFilters: TransactionFilters = {
  search: "",
  type: null,
  state: "all",
  currency: null,
  from: "",
  to: "",
  sort: DEFAULT_TRANSACTION_SORT,
  page: 1,
};

const oneOf = <T extends string>(value: string | null, options: readonly T[]): T | null =>
  options.find((option) => option === value) ?? null;

const dateOnly = (value: string | null) =>
  value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : "";

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseTransactionFilters(params: URLSearchParams): TransactionFilters {
  const page = Number(params.get("page"));
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    type: oneOf(params.get("type"), TRANSACTION_TYPES),
    state: oneOf(params.get("state"), STATE_FILTERS) ?? "all",
    currency: oneOf(params.get("currency"), CURRENCIES),
    from: dateOnly(params.get("from")),
    to: dateOnly(params.get("to")),
    sort: parseSort(params, TRANSACTION_SORT_FIELDS, DEFAULT_TRANSACTION_SORT),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeTransactionFilters(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("q", filters.search);
  if (filters.type) params.set("type", filters.type);
  if (filters.state !== "all") params.set("state", filters.state);
  if (filters.currency) params.set("currency", filters.currency);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  writeSort(params, filters.sort, DEFAULT_TRANSACTION_SORT);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/** Search and filters, not the order: "Tozalash" keeps that. */
export function hasActiveTransactionFilters(filters: TransactionFilters): boolean {
  return !!(
    filters.search ||
    filters.type ||
    filters.state !== "all" ||
    filters.currency ||
    filters.from ||
    filters.to
  );
}

/** GET /transactions parameters. `draftsOnly`: the approval page. */
export function toListParams(
  filters: TransactionFilters,
  draftsOnly: boolean,
): TransactionListParams {
  const state = draftsOnly ? "draft" : filters.state;
  return {
    search: filters.search,
    type: filters.type,
    status: state === "draft" ? "DRAFT" : state === "approved" ? "APPROVED" : null,
    archived: state === "archived",
    currency: filters.currency,
    paidFrom: filters.from,
    paidTo: filters.to,
    sort: filters.sort,
    page: filters.page,
    pageSize: TRANSACTIONS_PAGE_SIZE,
  };
}
