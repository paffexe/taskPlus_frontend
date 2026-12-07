import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { ORDERS_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";
import type { ManagerRef } from "@/entities/manager/@x/order";
import type { OrderStatus, WorkType } from "../model/status";

/** An employee an order names (seller, team member); `active: false` = left or archived. */
export type EmployeeRef = { id: number; fullName: string; active: boolean };

/** One of the company's order parts (Backend, Frontend…), handoff §10. */
export type OrderPart = { id: number; name: string; archivedAt: string | null };

/** One person on an order's team, in the order people were added. */
export type OrderTeamMember = {
  user: EmployeeRef;
  /** By name. */
  parts: OrderPart[];
  assignedAt: string;
};

/** One row of GET /orders. */
export type OrderListItem = {
  id: number;
  moduleName: string;
  workType: WorkType;
  status: OrderStatus;
  client: {
    id: number;
    name: string;
    parent: { id: number; name: string } | null;
    archivedAt: string | null;
  };
  project: { id: number; name: string; archivedAt: string | null };
  service: { id: number; name: string; archivedAt: string | null };
  manager: ManagerRef;
  soldBy: EmployeeRef;
  team: OrderTeamMember[];
  /**
   * Whole units of `currency`. Both keys are **missing** (not null) for users without
   * `orders.read_amounts`.
   */
  agreedAmount?: string;
  currency?: Currency;
  /** YYYY-MM-DD. */
  agreedAt: string;
  deadline: string | null;
  /** Days past the deadline (to delivery, or to today); 0 on time; null without one or cancelled. */
  daysLate: number | null;
  createdAt: string;
  /** The order's own archive date (its project or client may be archived instead). */
  archivedAt: string | null;
};

/** GET /orders/:id, and the answer of every write. */
export type OrderCard = OrderListItem & {
  note: string | null;
  startedAt: string | null;
  deliveredAt: string | null;
  acceptedAt: string | null;
  updatedAt: string;
};

export type ArchivedFilter = "false" | "true" | "all";

export type OrderSortField = "id" | "createdAt" | "agreedAt" | "deadline";

/** `?…` of GET /orders. */
export type OrderListParams = {
  search?: string;
  /** That client's own orders (not its branches'). */
  clientId?: number | null;
  projectId?: number | null;
  serviceId?: number | null;
  managerId?: number | null;
  soldById?: number | null;
  /** A current team member. */
  memberId?: number | null;
  /** Empty: every status. */
  statuses?: readonly OrderStatus[];
  workType?: WorkType | null;
  /** Not delivered yet and past the deadline. */
  overdue?: boolean;
  archived: ArchivedFilter;
  sort: OrderSortField;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
};

export type OrderPage = {
  items: OrderListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** GET /orders — filtered, sorted and paged on the backend. */
export function getOrders(params: OrderListParams) {
  const query = new URLSearchParams({
    archived: params.archived,
    sort: params.sort,
    order: params.order,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.search) query.set("search", params.search);
  if (params.clientId) query.set("clientId", String(params.clientId));
  if (params.projectId) query.set("projectId", String(params.projectId));
  if (params.serviceId) query.set("serviceId", String(params.serviceId));
  if (params.managerId) query.set("managerId", String(params.managerId));
  if (params.soldById) query.set("soldById", String(params.soldById));
  if (params.memberId) query.set("memberId", String(params.memberId));
  if (params.statuses?.length) query.set("status", params.statuses.join(","));
  if (params.workType) query.set("workType", params.workType);
  if (params.overdue) query.set("overdue", "true");
  return apiClient<OrderPage>(`/orders?${query}`);
}

export const orderQueries = {
  all: () => ORDERS_QUERY_KEY,
  list: (params: OrderListParams) =>
    queryOptions({
      queryKey: [...ORDERS_QUERY_KEY, "list", params],
      queryFn: () => getOrders(params),
      // Keep the current page on screen while the next one (or a new filter) loads.
      placeholderData: keepPreviousData,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...ORDERS_QUERY_KEY, "detail", id],
      queryFn: () => apiClient<OrderCard>(`/orders/${id}`),
    }),
  /** By name, not paged. */
  parts: (archived: ArchivedFilter = "false") =>
    queryOptions({
      queryKey: [...ORDERS_QUERY_KEY, "parts", archived],
      queryFn: () =>
        apiClient<OrderPart[]>(`/orders/parts?${new URLSearchParams({ archived })}`),
      staleTime: 60_000,
    }),
};

/** POST /orders/reassign-manager body. */
export type ReassignOrdersDto = {
  fromManagerId: number;
  toManagerId: number;
  /** Only this project's open orders. */
  projectId?: number;
  /** Only this client's own open orders. */
  clientId?: number;
  reason?: string;
};

/**
 * Moves every open order (not closed, cancelled or archived) of one manager to another;
 * answers how many moved (0 is fine).
 */
export function reassignOrders(dto: ReassignOrdersDto) {
  return apiClient<{ moved: number }>("/orders/reassign-manager", {
    method: "POST",
    body: JSON.stringify(dto),
  });
}
