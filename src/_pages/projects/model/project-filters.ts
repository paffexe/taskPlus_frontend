import type { ProjectArchivedFilter, ProjectListParams, ProjectSortField } from "@/entities/project";
import { ID_ASC, parseSort, writeSort, type SortState } from "@/shared/lib/sorting";

/** Columns GET /projects sorts by. */
export const PROJECT_SORT_FIELDS = ["id", "name", "createdAt"] as const satisfies readonly ProjectSortField[];
export const DEFAULT_PROJECT_SORT: SortState<ProjectSortField> = ID_ASC;
export const PROJECTS_PAGE_SIZE = 20;

/**
 * List filters, kept in the URL (`?q=&client=&manager=&status=&archived=&sort=&order=&page=`)
 * so they survive reloads and can be linked to (a client card's "Barcha loyihalar").
 */
export type ProjectFilters = {
  /** Project name, client name or the client's head company name. */
  search: string;
  /** That client's own projects (not its branches'). */
  clientId: number | null;
  managerId: number | null;
  statusId: number | null;
  archived: ProjectArchivedFilter;
  sort: SortState<ProjectSortField>;
  page: number;
};

export const defaultProjectFilters: ProjectFilters = {
  search: "",
  clientId: null,
  managerId: null,
  statusId: null,
  archived: "false",
  sort: DEFAULT_PROJECT_SORT,
  page: 1,
};

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
};

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseProjectFilters(params: URLSearchParams): ProjectFilters {
  const archived = params.get("archived");
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    clientId: positiveInt(params.get("client")),
    managerId: positiveInt(params.get("manager")),
    statusId: positiveInt(params.get("status")),
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: parseSort(params, PROJECT_SORT_FIELDS, DEFAULT_PROJECT_SORT),
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeProjectFilters(filters: Partial<ProjectFilters>): string {
  const f = { ...defaultProjectFilters, ...filters };
  const params = new URLSearchParams();
  if (f.search) params.set("q", f.search);
  if (f.clientId) params.set("client", String(f.clientId));
  if (f.managerId) params.set("manager", String(f.managerId));
  if (f.statusId) params.set("status", String(f.statusId));
  if (f.archived !== "false") params.set("archived", f.archived);
  writeSort(params, f.sort, DEFAULT_PROJECT_SORT);
  if (f.page > 1) params.set("page", String(f.page));
  return params.toString();
}

/** Search and filters, not the order: "Tozalash" keeps the column the table is sorted by. */
export function hasActiveProjectFilters(filters: ProjectFilters): boolean {
  return !!(
    filters.search ||
    filters.clientId ||
    filters.managerId ||
    filters.statusId ||
    filters.archived !== "false"
  );
}

/** GET /projects parameters for the filters. */
export function toListParams(filters: ProjectFilters): ProjectListParams {
  return {
    search: filters.search,
    clientId: filters.clientId,
    managerId: filters.managerId,
    statusId: filters.statusId,
    archived: filters.archived,
    sort: filters.sort.field,
    order: filters.sort.order,
    page: filters.page,
    pageSize: PROJECTS_PAGE_SIZE,
  };
}
