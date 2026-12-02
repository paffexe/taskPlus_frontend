import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { usersQueries, type UserCardDto } from "./users";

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

/** PUT /users/:id/access body: the whole set, as in a checkbox grid. */
export type SetAccessDto = { roleIds: number[]; permissionKeys: string[] };

/** Needs `users.manage_access`; never on yourself (handoff §6). */
export function useSetUserAccess(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SetAccessDto) =>
      apiClient<UserCardDto>(`/users/${id}/access`, { method: "PUT", body: JSON.stringify(dto) }),
    onSuccess: (card) => {
      queryClient.setQueryData(usersQueries.detail(id).queryKey, card);
      // Role badges in the list, and role user counts.
      void queryClient.invalidateQueries({ queryKey: usersQueries.lists() });
      void queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}
