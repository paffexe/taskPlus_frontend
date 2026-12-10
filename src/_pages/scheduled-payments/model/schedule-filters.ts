import {
  OWED_SCHEDULE_STATUSES,
  SCHEDULE_STATUSES,
  type ScheduleArchivedFilter,
  type ScheduleListParams,
  type ScheduleSortField,
  type ScheduleStatus,
} from "@/entities/scheduled-payment";
import { parseSort, writeSort, type SortState } from "@/shared/lib/sorting";

/** Columns GET /scheduled-payments sorts by. */
const SCHEDULE_SORT_FIELDS = [
  "id",
  "createdAt",
  "dueOn",
  "amount",
] as const satisfies readonly ScheduleSortField[];
/** Soonest first: "who owes what next". Those without a date come last. */
export const DEFAULT_SCHEDULE_SORT: SortState<ScheduleSortField> = { field: "dueOn", order: "asc" };
export const SCHEDULE_PAGE_SIZE = 20;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * List filters, kept in the URL (`?q=&status=&manager=&client=&project=&from=&to=&archived=
 * &sort=&order=&page=`) so they survive reloads and can be linked to.
 */
export type ScheduleFilters = {
  search: string;
  /** Default: still owed. Empty = every status. */
  statuses: readonly ScheduleStatus[];
  managerId: number | null;
  /** That client's own orders (not its branches'). */
  clientId: number | null;
  projectId: number | null;
  /** YYYY-MM-DD on the effective due date; "" = none. */
  dueFrom: string;
  dueTo: string;
  archived: ScheduleArchivedFilter;
  sort: SortState<ScheduleSortField>;
  page: number;
};

export const defaultScheduleFilters: ScheduleFilters = {
  search: "",
  statuses: OWED_SCHEDULE_STATUSES,
  managerId: null,
  clientId: null,
  projectId: null,
  dueFrom: "",
  dueTo: "",
  archived: "false",
  sort: DEFAULT_SCHEDULE_SORT,
  page: 1,
};

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
};

/** Same statuses, in any order. */
export function sameStatuses(a: readonly ScheduleStatus[], b: readonly ScheduleStatus[]): boolean {
  return a.length === b.length && a.every((status) => b.includes(status));
}

/** Absent → still owed; "all" → every status; else a comma list (unknown ones dropped). */
function parseStatuses(value: string | null): readonly ScheduleStatus[] {
  if (!value) return OWED_SCHEDULE_STATUSES;
  if (value === "all") return [];
  const picked = SCHEDULE_STATUSES.filter((status) => value.split(",").includes(status));
  return picked.length > 0 ? picked : OWED_SCHEDULE_STATUSES;
}

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseScheduleFilters(params: URLSearchParams): ScheduleFilters {
  const archived = params.get("archived");
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    statuses: parseStatuses(params.get("status")),
    managerId: positiveInt(params.get("manager")),
    clientId: positiveInt(params.get("client")),
    projectId: positiveInt(params.get("project")),
    dueFrom: DATE.test(from) ? from : "",
    dueTo: DATE.test(to) ? to : "",
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: parseSort(params, SCHEDULE_SORT_FIELDS, DEFAULT_SCHEDULE_SORT),
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeScheduleFilters(f: ScheduleFilters): string {
  const params = new URLSearchParams();
  if (f.search) params.set("q", f.search);
  if (f.statuses.length === 0) params.set("status", "all");
  else if (!sameStatuses(f.statuses, OWED_SCHEDULE_STATUSES)) {
    params.set("status", SCHEDULE_STATUSES.filter((s) => f.statuses.includes(s)).join(","));
  }
  if (f.managerId) params.set("manager", String(f.managerId));
  if (f.clientId) params.set("client", String(f.clientId));
  if (f.projectId) params.set("project", String(f.projectId));
  if (f.dueFrom) params.set("from", f.dueFrom);
  if (f.dueTo) params.set("to", f.dueTo);
  if (f.archived !== "false") params.set("archived", f.archived);
  writeSort(params, f.sort, DEFAULT_SCHEDULE_SORT);
  if (f.page > 1) params.set("page", String(f.page));
  return params.toString();
}

/** How many of the rarer filters (in the "Filtrlar" popover) are set; the date range is one. */
export function countMoreFilters(f: ScheduleFilters): number {
  return [f.dueFrom || f.dueTo, f.clientId, f.projectId, f.archived !== "false"].filter(Boolean)
    .length;
}

/** Search and filters, not the order: "Tozalash" keeps that. */
export function hasActiveScheduleFilters(f: ScheduleFilters): boolean {
  return !!(
    f.search ||
    !sameStatuses(f.statuses, OWED_SCHEDULE_STATUSES) ||
    f.managerId ||
    countMoreFilters(f) > 0
  );
}

/** GET /scheduled-payments parameters for the filters. */
export function toListParams({ sort, ...filters }: ScheduleFilters): ScheduleListParams {
  // A reversed range is refused (400): the filter says so, the list ignores it meanwhile.
  const reversed = !!filters.dueFrom && !!filters.dueTo && filters.dueTo < filters.dueFrom;
  return {
    ...filters,
    ...(reversed ? { dueFrom: "", dueTo: "" } : {}),
    sort: sort.field,
    order: sort.order,
    pageSize: SCHEDULE_PAGE_SIZE,
  };
}

/** Monday and Sunday of the week `today` is in (YYYY-MM-DD). */
export function weekOf(today: string): { from: string; to: string } {
  const date = new Date(`${today}T00:00:00Z`);
  const fromMonday = (date.getUTCDay() + 6) % 7;
  const monday = new Date(date.getTime() - fromMonday * 86_400_000);
  const sunday = new Date(monday.getTime() + 6 * 86_400_000);
  return { from: monday.toISOString().slice(0, 10), to: sunday.toISOString().slice(0, 10) };
}
