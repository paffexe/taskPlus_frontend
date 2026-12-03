import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "./client";

/** GET /permissions: the catalogue, grouped by resource and sorted (handoff §6). */
export type PermissionGroupDto = {
  resource: string;
  permissions: { key: string; description: string | null }[];
};

export const permissionQueries = {
  catalogue: () =>
    queryOptions({
      queryKey: ["permissions", "catalogue"],
      queryFn: () => apiClient<PermissionGroupDto[]>("/permissions"),
      // Changes only with a backend release.
      staleTime: 60 * 60_000,
    }),
};
