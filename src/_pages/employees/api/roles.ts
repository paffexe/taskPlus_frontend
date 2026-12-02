import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";

/** GET /roles item (handoff §6). */
export type RoleDto = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
  activeUserCount: number;
  archivedAt: string | null;
};

/** GET /roles — active roles, system roles first. Needs `roles.read`. */
export function getRoles() {
  return apiClient<RoleDto[]>("/roles");
}

export const rolesQueries = {
  list: () =>
    queryOptions({
      queryKey: ["roles", "list"],
      queryFn: getRoles,
      staleTime: 5 * 60_000,
    }),
};
