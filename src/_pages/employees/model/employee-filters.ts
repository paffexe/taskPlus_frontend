import { ID_ASC, parseSort, writeSort, type SortState } from "@/shared/lib/sorting";
import type { UserStatus } from "../api/users";

export type ArchivedFilter = "false" | "true" | "all";

/**
 * Columns the employee table sorts by. GET /users also takes `createdAt`, but its rows carry
 * no date, and id order is creation order anyway.
 */
export const EMPLOYEE_SORT_FIELDS = ["id"] as const;
export type EmployeeSortField = (typeof EMPLOYEE_SORT_FIELDS)[number];
export const DEFAULT_EMPLOYEE_SORT: SortState<EmployeeSortField> = ID_ASC;

/**
 * List filters, kept in the URL (`?q=&status=&role=&archived=&sort=&order=&page=`) so they
 * survive reloads.
 */
export type EmployeeFilters = {
  search: string;
  status: UserStatus | null;
  roleId: number | null;
  archived: ArchivedFilter;
  sort: SortState<EmployeeSortField>;
  page: number;
};

export const defaultEmployeeFilters: EmployeeFilters = {
  search: "",
  status: null,
  roleId: null,
  archived: "false",
  sort: DEFAULT_EMPLOYEE_SORT,
  page: 1,
};

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseEmployeeFilters(params: URLSearchParams): EmployeeFilters {
  const status = params.get("status");
  const archived = params.get("archived");
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    status: status === "ACTIVE" || status === "INACTIVE" ? status : null,
    roleId: positiveInt(params.get("role")),
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: parseSort(params, EMPLOYEE_SORT_FIELDS, DEFAULT_EMPLOYEE_SORT),
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeEmployeeFilters(filters: EmployeeFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("q", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (filters.roleId) params.set("role", String(filters.roleId));
  if (filters.archived !== "false") params.set("archived", filters.archived);
  writeSort(params, filters.sort, DEFAULT_EMPLOYEE_SORT);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/** Search and filters, not the order: "Tozalash" keeps the column the table is sorted by. */
export function hasActiveFilters(filters: EmployeeFilters): boolean {
  return !!(filters.search || filters.status || filters.roleId || filters.archived !== "false");
}
