import {
  OPEN_REQUEST_STATUSES,
  REQUEST_STATUSES,
  type RequestArchivedFilter,
  type RequestListParams,
  type RequestSortField,
  type RequestStatus,
} from "@/entities/change-request";
import { ID_ASC, parseSort, writeSort, type SortState } from "@/shared/lib/sorting";

/** Columns GET /change-requests sorts by. */
const REQUEST_SORT_FIELDS = [
  "id",
  "createdAt",
  "receivedOn",
  "deadline",
] as const satisfies readonly RequestSortField[];
export const DEFAULT_REQUEST_SORT: SortState<RequestSortField> = ID_ASC;
export const REQUESTS_PAGE_SIZE = 20;

/**
 * List filters, kept in the URL (`?q=&status=&manager=&assignee=&overdue=&client=&project=
 * &archived=&sort=&order=&page=`) so they survive reloads and can be linked to.
 */
export type RequestFilters = {
  search: string;
  /** Default: the open ones. Empty = every status. */
  statuses: readonly RequestStatus[];
  managerId: number | null;
  assigneeId: number | null;
  overdue: boolean;
  /** That client's own requests (not its branches'). */
  clientId: number | null;
  projectId: number | null;
  archived: RequestArchivedFilter;
  sort: SortState<RequestSortField>;
  page: number;
};

export const defaultRequestFilters: RequestFilters = {
  search: "",
  statuses: OPEN_REQUEST_STATUSES,
  managerId: null,
  assigneeId: null,
  overdue: false,
  clientId: null,
  projectId: null,
  archived: "false",
  sort: DEFAULT_REQUEST_SORT,
  page: 1,
};

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
};

/** Same statuses, in any order. */
export function sameStatuses(a: readonly RequestStatus[], b: readonly RequestStatus[]): boolean {
  return a.length === b.length && a.every((status) => b.includes(status));
}

/** Absent → the open ones; "all" → every status; else a comma list (unknown ones dropped). */
function parseStatuses(value: string | null): readonly RequestStatus[] {
  if (!value) return OPEN_REQUEST_STATUSES;
  if (value === "all") return [];
  const picked = REQUEST_STATUSES.filter((status) => value.split(",").includes(status));
  return picked.length > 0 ? picked : OPEN_REQUEST_STATUSES;
}

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseRequestFilters(params: URLSearchParams): RequestFilters {
  const archived = params.get("archived");
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    statuses: parseStatuses(params.get("status")),
    managerId: positiveInt(params.get("manager")),
    assigneeId: positiveInt(params.get("assignee")),
    overdue: params.get("overdue") === "1",
    clientId: positiveInt(params.get("client")),
    projectId: positiveInt(params.get("project")),
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: parseSort(params, REQUEST_SORT_FIELDS, DEFAULT_REQUEST_SORT),
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeRequestFilters(f: RequestFilters): string {
  const params = new URLSearchParams();
  if (f.search) params.set("q", f.search);
  if (f.statuses.length === 0) params.set("status", "all");
  else if (!sameStatuses(f.statuses, OPEN_REQUEST_STATUSES)) {
    params.set("status", REQUEST_STATUSES.filter((s) => f.statuses.includes(s)).join(","));
  }
  if (f.managerId) params.set("manager", String(f.managerId));
  if (f.assigneeId) params.set("assignee", String(f.assigneeId));
  if (f.overdue) params.set("overdue", "1");
  if (f.clientId) params.set("client", String(f.clientId));
  if (f.projectId) params.set("project", String(f.projectId));
  if (f.archived !== "false") params.set("archived", f.archived);
  writeSort(params, f.sort, DEFAULT_REQUEST_SORT);
  if (f.page > 1) params.set("page", String(f.page));
  return params.toString();
}

/** How many of the rarer filters (in the "Filtrlar" popover) are set. */
export function countMoreFilters(f: RequestFilters): number {
  return [f.clientId, f.projectId, f.archived !== "false"].filter(Boolean).length;
}

/** Search and filters, not the order: "Tozalash" keeps that. */
export function hasActiveRequestFilters(f: RequestFilters): boolean {
  return !!(
    f.search ||
    !sameStatuses(f.statuses, OPEN_REQUEST_STATUSES) ||
    f.managerId ||
    f.assigneeId ||
    f.overdue ||
    countMoreFilters(f) > 0
  );
}

/** GET /change-requests parameters for the filters. */
export function toListParams({ sort, ...filters }: RequestFilters): RequestListParams {
  return { ...filters, sort: sort.field, order: sort.order, pageSize: REQUESTS_PAGE_SIZE };
}
