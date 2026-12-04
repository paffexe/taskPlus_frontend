import { infiniteQueryOptions, queryOptions, type QueryKey } from "@tanstack/react-query";
import { EMPLOYEES_QUERY_KEY, apiClient } from "@/shared/api";

/** A responsible manager as clients and projects show it (handoff §7). */
export type ManagerRef = {
  id: number;
  fullName: string;
  /** False once the employee left or was archived: the record needs a new manager. */
  active: boolean;
};

/** One of GET /users/manager-options: active employees with the manager or head role. */
export type ManagerOption = { id: number; fullName: string };

/** One row of a client's or project's manager history, newest first. */
export type ManagerChange = {
  id: number;
  /** `null`: there was none (the first assignment). */
  from: ManagerRef | null;
  /** `null`: cleared (clients only). */
  to: ManagerRef | null;
  reason: string | null;
  changedAt: string;
  /** `fullName: null` = a deleted employee; `null` = the system. */
  changedBy: { id: number; fullName: string | null } | null;
};

type Page<T> = { items: T[]; total: number; page: number; pageSize: number; totalPages: number };

/** Longest `reason` the backend keeps. */
export const MANAGER_REASON_MAX_LENGTH = 500;

const HISTORY_PAGE_SIZE = 10;

export const managerQueries = {
  /** Under the employees key: hiring, archiving or a role change refreshes it. */
  options: () =>
    queryOptions({
      queryKey: [...EMPLOYEES_QUERY_KEY, "manager-options"],
      queryFn: () => apiClient<ManagerOption[]>("/users/manager-options"),
      staleTime: 60_000,
    }),
  /**
   * GET `<path>/manager-history`, ten at a time. `key` is the record's own query key, so the
   * history refreshes with the record.
   */
  history: (key: QueryKey, path: string) =>
    infiniteQueryOptions({
      queryKey: [...key, "manager-history"],
      queryFn: ({ pageParam }) =>
        apiClient<Page<ManagerChange>>(
          `${path}/manager-history?${new URLSearchParams({
            page: String(pageParam),
            pageSize: String(HISTORY_PAGE_SIZE),
          })}`,
        ),
      initialPageParam: 1,
      getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    }),
};
