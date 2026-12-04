import type { ServiceArchivedFilter, ServiceListParams, ServiceSortField } from "@/entities/service";
import { ID_ASC, parseSort, writeSort, type SortState } from "@/shared/lib/sorting";

/** Columns GET /services sorts by. */
export const SERVICE_SORT_FIELDS = ["id", "name", "createdAt"] as const satisfies readonly ServiceSortField[];
export const DEFAULT_SERVICE_SORT: SortState<ServiceSortField> = ID_ASC;
export const SERVICES_PAGE_SIZE = 20;

/**
 * List filters, kept in the URL (`?q=&category=&archived=&sort=&order=&page=`) so they
 * survive reloads and can be linked to (a category's service count in Settings).
 */
export type ServiceFilters = {
  /** Part of the service name. */
  search: string;
  categoryId: number | null;
  archived: ServiceArchivedFilter;
  sort: SortState<ServiceSortField>;
  page: number;
};

export const defaultServiceFilters: ServiceFilters = {
  search: "",
  categoryId: null,
  archived: "false",
  sort: DEFAULT_SERVICE_SORT,
  page: 1,
};

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
};

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseServiceFilters(params: URLSearchParams): ServiceFilters {
  const archived = params.get("archived");
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    categoryId: positiveInt(params.get("category")),
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: parseSort(params, SERVICE_SORT_FIELDS, DEFAULT_SERVICE_SORT),
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeServiceFilters(filters: Partial<ServiceFilters>): string {
  const f = { ...defaultServiceFilters, ...filters };
  const params = new URLSearchParams();
  if (f.search) params.set("q", f.search);
  if (f.categoryId) params.set("category", String(f.categoryId));
  if (f.archived !== "false") params.set("archived", f.archived);
  writeSort(params, f.sort, DEFAULT_SERVICE_SORT);
  if (f.page > 1) params.set("page", String(f.page));
  return params.toString();
}

/** Search and filters, not the order: "Tozalash" keeps the column the table is sorted by. */
export function hasActiveServiceFilters(filters: ServiceFilters): boolean {
  return !!(filters.search || filters.categoryId || filters.archived !== "false");
}

/** GET /services parameters for the filters. */
export function toListParams(filters: ServiceFilters): ServiceListParams {
  return {
    search: filters.search,
    categoryId: filters.categoryId,
    archived: filters.archived,
    sort: filters.sort.field,
    order: filters.sort.order,
    page: filters.page,
    pageSize: SERVICES_PAGE_SIZE,
  };
}
