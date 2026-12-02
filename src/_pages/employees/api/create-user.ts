import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { usersQueries, type UserListItemDto } from "./users";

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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersQueries.all() }),
  });
}
