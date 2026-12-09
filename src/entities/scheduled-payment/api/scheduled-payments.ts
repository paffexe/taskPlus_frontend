import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { ManagerRef } from "@/entities/manager/@x/scheduled-payment";
import type { EmployeeRef, OrderStatus } from "@/entities/order/@x/scheduled-payment";
import type { PaymentStage } from "@/entities/transaction/@x/scheduled-payment";
import { TRANSACTIONS_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";
import type { Due } from "../model/due";
import type { ScheduleStatus } from "../model/status";

/**
 * Under the money key: approving, reversing or linking an income and accepting an order all
 * change a schedule, and each of those already refreshes the money queries.
 */
const SCHEDULE_KEY = [...TRANSACTIONS_QUERY_KEY, "schedule"] as const;

/** One row of GET /scheduled-payments (handoff §14). Money is whole units of `currency`. */
export type PlannedListItem = {
  id: number;
  order: { id: number; moduleName: string; status: OrderStatus; archivedAt: string | null };
  project: { id: number; name: string; archivedAt: string | null };
  client: {
    id: number;
    name: string;
    parent: { id: number; name: string } | null;
    archivedAt: string | null;
  };
  /** The order's responsible manager. */
  manager: ManagerRef;
  /** The order's. */
  currency: Currency;
  amount: string;
  /** Approved linked incomes, after their reversals. */
  paid: string;
  /** Linked drafts. */
  awaitingApproval: string;
  /** max(amount − paid, 0). */
  left: string;
  /** max(paid − amount, 0). */
  overpaid: string;
  stage: PaymentStage;
  /** What was planned. */
  due: Due;
  /** The effective date; `null` while waiting for the order's acceptance. */
  dueOn: string | null;
  status: ScheduleStatus;
  /** Only while overdue. */
  daysLate: number | null;
  note: string | null;
  /** Cancelled by hand (its order's cancelling doesn't set it). */
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  /** The planned payment's own archive date. */
  archivedAt: string | null;
};

/** An income linked to a planned payment, or not linked yet. */
export type LinkedIncome = {
  transactionId: number;
  status: "DRAFT" | "APPROVED";
  /** ISO 8601. */
  paidAt: string;
  /** Approved: after reversals; draft: as entered. */
  amount: string;
};

/** A move of the due date. */
export type DueChange = {
  from: Due;
  to: Due;
  reason: string | null;
  /** `null`: an employee deleted for good. */
  by: EmployeeRef | null;
  at: string;
};

/** GET /scheduled-payments/:id, and the answer of every write to one. */
export type PlannedCard = PlannedListItem & {
  /** Oldest first; only incomes the user may open. */
  payments: LinkedIncome[];
  /** Oldest first. */
  dueChanges: DueChange[];
  cancelledBy: EmployeeRef | null;
  updatedAt: string;
};

export type ScheduleItem = PlannedListItem & { payments: LinkedIncome[] };

/** GET /orders/:id/payment-schedule. */
export type OrderSchedule = {
  orderId: number;
  currency: Currency;
  agreedAmount: string;
  /** Items that aren't cancelled. */
  planned: string;
  /** agreedAmount − planned; negative = more planned than agreed. */
  unplanned: string;
  /** Every approved income of the order, after reversals. */
  paid: string;
  /** The part of `paid` not linked to any item. */
  unmatchedPaid: string;
  nextExpected: { id: number; dueOn: string | null; left: string; status: ScheduleStatus } | null;
  /** Not archived; by effective date (none last), then id. */
  items: ScheduleItem[];
  /** Incomes not linked to any item (only the ones the user may open). */
  unmatchedPayments: LinkedIncome[];
};

export type ScheduleTotal = { currency: Currency; amount: string; paid: string; left: string };

export type ScheduleListPage = {
  items: PlannedListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  /** Every matching row (not just the page), one entry per currency. */
  totals: ScheduleTotal[];
};

export type ScheduleArchivedFilter = "false" | "true" | "all";
export type ScheduleSortField = "id" | "createdAt" | "dueOn" | "amount";

/** `?…` of GET /scheduled-payments. */
export type ScheduleListParams = {
  search?: string;
  orderId?: number | null;
  clientId?: number | null;
  projectId?: number | null;
  managerId?: number | null;
  /** Empty: every status. */
  statuses?: readonly ScheduleStatus[];
  /** YYYY-MM-DD on the effective date; "" for none. */
  dueFrom?: string;
  dueTo?: string;
  archived: ScheduleArchivedFilter;
  sort: ScheduleSortField;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
};

function getSchedule(params: ScheduleListParams) {
  const query = new URLSearchParams({
    archived: params.archived,
    sort: params.sort,
    order: params.order,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.search) query.set("search", params.search);
  if (params.orderId) query.set("orderId", String(params.orderId));
  if (params.clientId) query.set("clientId", String(params.clientId));
  if (params.projectId) query.set("projectId", String(params.projectId));
  if (params.managerId) query.set("managerId", String(params.managerId));
  if (params.statuses?.length) query.set("status", params.statuses.join(","));
  if (params.dueFrom) query.set("dueFrom", params.dueFrom);
  if (params.dueTo) query.set("dueTo", params.dueTo);
  return apiClient<ScheduleListPage>(`/scheduled-payments?${query}`);
}

export const scheduleQueries = {
  list: (params: ScheduleListParams) =>
    queryOptions({
      queryKey: [...SCHEDULE_KEY, "list", params],
      queryFn: () => getSchedule(params),
      // Keep the current page on screen while the next one (or a new filter) loads.
      placeholderData: keepPreviousData,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...SCHEDULE_KEY, "detail", id],
      queryFn: () => apiClient<PlannedCard>(`/scheduled-payments/${id}`),
    }),
  ofOrder: (orderId: number) =>
    queryOptions({
      queryKey: [...SCHEDULE_KEY, "of-order", orderId],
      queryFn: () => apiClient<OrderSchedule>(`/orders/${orderId}/payment-schedule`),
    }),
};

/**
 * PUT /transactions/:id/scheduled-payment: links an income to a planned payment of its order
 * (`null` unlinks). Answers the order's schedule.
 */
export function linkIncome(transactionId: number, scheduledPaymentId: number | null) {
  return apiClient<OrderSchedule>(`/transactions/${transactionId}/scheduled-payment`, {
    method: "PUT",
    body: JSON.stringify({ scheduledPaymentId }),
  });
}

/** The item an income is linked to, if any (archived ones aren't in the schedule). */
export function linkedItemOf(schedule: OrderSchedule, transactionId: number): ScheduleItem | null {
  return (
    schedule.items.find((item) =>
      item.payments.some((payment) => payment.transactionId === transactionId),
    ) ?? null
  );
}
