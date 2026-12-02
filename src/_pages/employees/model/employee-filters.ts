import type { UserStatus } from "../api/users";

export type ArchivedFilter = "false" | "true" | "all";

/** List filters, kept in the URL (`?q=&status=&role=&archived=&page=`) so they survive reloads. */
export type EmployeeFilters = {
  search: string;
  status: UserStatus | null;
  roleId: number | null;
  archived: ArchivedFilter;
  page: number;
};

export const defaultEmployeeFilters: EmployeeFilters = {
  search: "",
  status: null,
  roleId: null,
  archived: "false",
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
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

export function hasActiveFilters(filters: EmployeeFilters): boolean {
  return !!(filters.search || filters.status || filters.roleId || filters.archived !== "false");
}
