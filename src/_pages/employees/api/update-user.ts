import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { refreshManagerViews, usersQueries, type UserCardDto } from "./users";

/** PATCH /users/:id body: only the fields that changed; `null` clears one (not `fullName`). */
export type UpdateUserDto = {
  fullName?: string;
  phone?: string | null;
  telegramId?: string | null;
  department?: string | null;
  position?: string | null;
  hiredAt?: string | null;
  defaultSharePercent?: number | null;
};

export function updateUser(id: number, dto: UpdateUserDto) {
  return apiClient<UserCardDto>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(dto) });
}

/** Needs `users.update`; not allowed on archived employees. */
export function useUpdateUser(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateUserDto) => updateUser(id, dto),
    onSuccess: (card) => {
      queryClient.setQueryData(usersQueries.detail(id).queryKey, card);
      // A manager's new name shows on their clients and projects.
      refreshManagerViews(queryClient);
      return queryClient.invalidateQueries({ queryKey: usersQueries.lists() });
    },
  });
}
