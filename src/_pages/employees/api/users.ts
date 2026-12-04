import { keepPreviousData, queryOptions, type QueryClient } from "@tanstack/react-query";
import { managerQueries } from "@/entities/manager";
import { CLIENTS_QUERY_KEY, EMPLOYEES_QUERY_KEY, PROJECTS_QUERY_KEY, apiClient } from "@/shared/api";
import type { EmployeeFilters } from "../model/employee-filters";

export type UserStatus = "ACTIVE" | "INACTIVE";

/** One row of GET /users (handoff §6). */
export type UserListItemDto = {
  id: number;
  fullName: string;
  phone: string | null;
  username: string | null;
  hasLogin: boolean;
  department: string | null;
  position: string | null;
  status: UserStatus;
  roles: { id: number; key: string; name: string }[];
  /** ISO time; `null` = not archived. */
  archivedAt: string | null;
};

/** Full employee card: GET/POST/PATCH /users responses (handoff §6). */
export type UserCardDto = UserListItemDto & {
  /** Digits as a string (BIGINT). */
  telegramId: string | null;
  /** Decimal as a string, e.g. "30" or "12.5". */
  defaultSharePercent: string | null;
  /** YYYY-MM-DD. */
  hiredAt: string | null;
  extraPermissions: string[];
  effectivePermissions: string[];
  createdAt: string;
  updatedAt: string;
};

export type PageDto<T> = { items: T[]; total: number; page: number; pageSize: number };

export const EMPLOYEES_PAGE_SIZE = 20;

/** GET /users — filtered, sorted and paginated on the backend. */
export function getUsers(filters: EmployeeFilters) {
  const query = new URLSearchParams({
    archived: filters.archived,
    sort: filters.sort.field,
    order: filters.sort.order,
    page: String(filters.page),
    pageSize: String(EMPLOYEES_PAGE_SIZE),
  });
  if (filters.search) query.set("search", filters.search);
  if (filters.status) query.set("status", filters.status);
  if (filters.roleId) query.set("roleId", String(filters.roleId));
  return apiClient<PageDto<UserListItemDto>>(`/users?${query}`);
}

/** GET /users/:id — archived employees too. */
export function getUser(id: number) {
  return apiClient<UserCardDto>(`/users/${id}`);
}

export const usersQueries = {
  all: () => EMPLOYEES_QUERY_KEY,
  lists: () => [...usersQueries.all(), "list"] as const,
  list: (filters: EmployeeFilters) =>
    queryOptions({
      queryKey: [...usersQueries.lists(), filters],
      queryFn: () => getUsers(filters),
      // Keep the current page on screen while the next one (or a new filter) loads.
      placeholderData: keepPreviousData,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...usersQueries.all(), "detail", id],
      queryFn: () => getUser(id),
    }),
};

/**
 * After a change to an employee's roles, name, status or archive: who can be picked as a
 * responsible manager, and the managers clients and projects show (name, "left" badge).
 */
export function refreshManagerViews(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: managerQueries.options().queryKey });
  void queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEY });
  void queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY });
}
