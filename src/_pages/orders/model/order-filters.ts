import {
  OPEN_ORDER_STATUSES,
  ORDER_STATUSES,
  WORK_TYPES,
  type OrderArchivedFilter,
  type OrderListParams,
  type OrderSortField,
  type OrderStatus,
  type WorkType,
} from "@/entities/order";
import { ID_ASC, parseSort, writeSort, type SortState } from "@/shared/lib/sorting";

/** Columns GET /orders sorts by. */
export const ORDER_SORT_FIELDS = [
  "id",
  "createdAt",
  "agreedAt",
  "deadline",
] as const satisfies readonly OrderSortField[];
export const DEFAULT_ORDER_SORT: SortState<OrderSortField> = ID_ASC;
export const ORDERS_PAGE_SIZE = 20;

export type OrdersView = "table" | "kanban";

/**
 * List filters, kept in the URL (`?q=&status=&manager=&overdue=&client=&project=&service=
 * &seller=&member=&type=&archived=&sort=&order=&page=&view=`) so they survive reloads and can
 * be linked to (a project's "Barcha buyurtmalar").
 */
export type OrderFilters = {
  /** Module, project, client or head company name. */
  search: string;
  /** Default: the open ones. Empty = every status. */
  statuses: readonly OrderStatus[];
  managerId: number | null;
  overdue: boolean;
  /** That client's own orders (not its branches'). */
  clientId: number | null;
  projectId: number | null;
  serviceId: number | null;
  soldById: number | null;
  memberId: number | null;
  workType: WorkType | null;
  archived: OrderArchivedFilter;
  sort: SortState<OrderSortField>;
  page: number;
  view: OrdersView;
};

export const defaultOrderFilters: OrderFilters = {
  search: "",
  statuses: OPEN_ORDER_STATUSES,
  managerId: null,
  overdue: false,
  clientId: null,
  projectId: null,
  serviceId: null,
  soldById: null,
  memberId: null,
  workType: null,
  archived: "false",
  sort: DEFAULT_ORDER_SORT,
  page: 1,
  view: "table",
};

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
};

/** Same statuses, in any order. */
export function sameStatuses(a: readonly OrderStatus[], b: readonly OrderStatus[]): boolean {
  return a.length === b.length && a.every((status) => b.includes(status));
}

/** Absent → the open ones; "all" → every status; else a comma list (unknown ones dropped). */
function parseStatuses(value: string | null): readonly OrderStatus[] {
  if (!value) return OPEN_ORDER_STATUSES;
  if (value === "all") return [];
  const picked = ORDER_STATUSES.filter((status) => value.split(",").includes(status));
  return picked.length > 0 ? picked : OPEN_ORDER_STATUSES;
}

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseOrderFilters(params: URLSearchParams): OrderFilters {
  const archived = params.get("archived");
  const type = params.get("type") as WorkType | null;
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    statuses: parseStatuses(params.get("status")),
    managerId: positiveInt(params.get("manager")),
    overdue: params.get("overdue") === "1",
    clientId: positiveInt(params.get("client")),
    projectId: positiveInt(params.get("project")),
    serviceId: positiveInt(params.get("service")),
    soldById: positiveInt(params.get("seller")),
    memberId: positiveInt(params.get("member")),
    workType: type && WORK_TYPES.includes(type) ? type : null,
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: parseSort(params, ORDER_SORT_FIELDS, DEFAULT_ORDER_SORT),
    page: positiveInt(params.get("page")) ?? 1,
    view: params.get("view") === "kanban" ? "kanban" : "table",
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeOrderFilters(filters: Partial<OrderFilters>): string {
  const f = { ...defaultOrderFilters, ...filters };
  const params = new URLSearchParams();
  if (f.search) params.set("q", f.search);
  if (f.statuses.length === 0) params.set("status", "all");
  else if (!sameStatuses(f.statuses, OPEN_ORDER_STATUSES)) {
    params.set("status", ORDER_STATUSES.filter((s) => f.statuses.includes(s)).join(","));
  }
  if (f.managerId) params.set("manager", String(f.managerId));
  if (f.overdue) params.set("overdue", "1");
  if (f.clientId) params.set("client", String(f.clientId));
  if (f.projectId) params.set("project", String(f.projectId));
  if (f.serviceId) params.set("service", String(f.serviceId));
  if (f.soldById) params.set("seller", String(f.soldById));
  if (f.memberId) params.set("member", String(f.memberId));
  if (f.workType) params.set("type", f.workType);
  if (f.archived !== "false") params.set("archived", f.archived);
  writeSort(params, f.sort, DEFAULT_ORDER_SORT);
  if (f.page > 1) params.set("page", String(f.page));
  if (f.view !== "table") params.set("view", f.view);
  return params.toString();
}

/** How many of the rarer filters (in the "Filtrlar" popover) are set. */
export function countMoreFilters(filters: OrderFilters): number {
  return [
    filters.clientId,
    filters.projectId,
    filters.serviceId,
    filters.soldById,
    filters.memberId,
    filters.workType,
    filters.archived !== "false" ? filters.archived : null,
  ].filter(Boolean).length;
}

/** Search and filters, not the order or the view: "Tozalash" keeps those. */
export function hasActiveOrderFilters(filters: OrderFilters): boolean {
  return !!(
    filters.search ||
    !sameStatuses(filters.statuses, OPEN_ORDER_STATUSES) ||
    filters.managerId ||
    filters.overdue ||
    countMoreFilters(filters) > 0
  );
}

/** GET /orders parameters for the filters (the table's page). */
export function toListParams(filters: OrderFilters): OrderListParams {
  return {
    search: filters.search,
    statuses: filters.statuses,
    managerId: filters.managerId,
    overdue: filters.overdue,
    clientId: filters.clientId,
    projectId: filters.projectId,
    serviceId: filters.serviceId,
    soldById: filters.soldById,
    memberId: filters.memberId,
    workType: filters.workType,
    archived: filters.archived,
    sort: filters.sort.field,
    order: filters.sort.order,
    page: filters.page,
    pageSize: ORDERS_PAGE_SIZE,
  };
}
