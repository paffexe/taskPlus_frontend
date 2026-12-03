import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "./client";

/** GET /roles item (handoff §6). */
export type RoleDto = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
  /** Active links whose employee is not archived. */
  activeUserCount: number;
  archivedAt: string | null;
};

/** `?archived=` of GET /roles: active only, archived only, or both. */
export type RoleArchiveFilter = "false" | "true" | "all";

/** GET /roles — system roles first. Needs `roles.read`. */
export function getRoles(archived: RoleArchiveFilter = "false") {
  return apiClient<RoleDto[]>(`/roles?${new URLSearchParams({ archived })}`);
}

export const rolesQueries = {
  all: () => ["roles"] as const,
  lists: () => [...rolesQueries.all(), "list"] as const,
  list: (archived: RoleArchiveFilter = "false") =>
    queryOptions({
      queryKey: [...rolesQueries.lists(), archived],
      queryFn: () => getRoles(archived),
      staleTime: 5 * 60_000,
    }),
};
