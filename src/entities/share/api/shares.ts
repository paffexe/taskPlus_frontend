import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { EMPLOYEES_QUERY_KEY, ORDERS_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";
import type { SortState } from "@/shared/lib/sorting";
import type { ManagerRef } from "@/entities/manager/@x/share";
import type { ShareKind, ShareSetting } from "../model/share";

/** One row of GET /shares/employees (handoff §11). */
export type ShareEmployee = {
  id: number;
  fullName: string;
  active: boolean;
  archivedAt: string | null;
  /** Kind NONE when nothing is set. */
  setting: ShareSetting;
};

/** A fixed amount in another currency than the order: its payments can't be approved. */
export type ShareWarning = {
  code: "CURRENCY_MISMATCH";
  manager: { id: number; fullName: string };
  /** Where the fixed amount comes from. */
  source: "EMPLOYEE" | "ORDER";
  /** Null for people who may not see the manager's deal. */
  fixedAmount: string | null;
  currency: Currency | null;
};

/** GET /orders/:id/manager-share: what the order's next payment would use. */
export type OrderShare = {
  /** The order's own share; null = the manager's usual one applies. */
  override: ShareSetting | null;
  managerSetting: ShareSetting;
  manager: ManagerRef;
  shareWarning: ShareWarning | null;
};

export type ShareSortField = "id" | "fullName";

export type ShareEmployeeFilters = {
  search: string;
  /** Null: every kind. */
  kind: ShareKind | null;
  sort: SortState<ShareSortField>;
  page: number;
};

export type ShareEmployeePage = {
  items: ShareEmployee[];
  total: number;
  page: number;
  pageSize: number;
};

export const SHARE_EMPLOYEES_PAGE_SIZE = 20;

function getShareEmployees({ search, kind, sort, page }: ShareEmployeeFilters) {
  const query = new URLSearchParams({
    archived: "false",
    sort: sort.field,
    order: sort.order,
    page: String(page),
    pageSize: String(SHARE_EMPLOYEES_PAGE_SIZE),
  });
  if (search) query.set("search", search);
  if (kind) query.set("kind", kind);
  return apiClient<ShareEmployeePage>(`/shares/employees?${query}`);
}

/** All need `shares.read`. */
export const shareQueries = {
  // Under the employees key: they are refreshed together.
  employeeLists: () => [...EMPLOYEES_QUERY_KEY, "shares"] as const,
  employees: (filters: ShareEmployeeFilters) =>
    queryOptions({
      queryKey: [...shareQueries.employeeLists(), filters],
      queryFn: () => getShareEmployees(filters),
      placeholderData: keepPreviousData,
    }),
  // Under the orders key: a new manager or currency changes what applies.
  orders: () => [...ORDERS_QUERY_KEY, "manager-share"] as const,
  order: (orderId: number) =>
    queryOptions({
      queryKey: [...shareQueries.orders(), orderId],
      queryFn: () => apiClient<OrderShare>(`/orders/${orderId}/manager-share`),
    }),
};
