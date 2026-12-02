import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { usersQueries, type UserCardDto } from "./users";

/** POST /users body. Only `fullName` is required; leave out what was not filled in. */
export type CreateUserDto = {
  fullName: string;
  phone?: string;
  telegramId?: string;
  department?: string;
  position?: string;
  hiredAt?: string;
  defaultSharePercent?: number;
};

export function createUser(dto: CreateUserDto) {
  return apiClient<UserCardDto>("/users", { method: "POST", body: JSON.stringify(dto) });
}

/** Needs `users.create`. Refreshes every employees list on success. */
export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUser,
    onSuccess: (created) => {
      queryClient.setQueryData(usersQueries.detail(created.id).queryKey, created);
      return queryClient.invalidateQueries({ queryKey: usersQueries.lists() });
    },
  });
}
