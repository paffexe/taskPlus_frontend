import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, rolesQueries } from "@/shared/api";
import { refreshManagerViews, usersQueries, type UserCardDto } from "./users";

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
      void queryClient.invalidateQueries({ queryKey: rolesQueries.all() });
      // Gaining or losing the manager / head role changes who can be a responsible manager.
      refreshManagerViews(queryClient);
    },
  });
}
