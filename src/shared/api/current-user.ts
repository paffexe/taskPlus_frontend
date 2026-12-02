import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "./client";

/** The five roles from TZ §2. */
export type UserRole = "super_admin" | "head" | "manager" | "developer" | "accountant";

export type UserStatus = "active" | "inactive";

/**
 * The signed-in employee (TZ §3.1 employee card).
 * Expected backend contract (to be confirmed): GET /users/me → CurrentUserDto.
 */
export type CurrentUserDto = {
  id: string;
  fullName: string;
  login: string;
  phone: string;
  /** Telegram @username once the account is linked via the bot; null before that. */
  telegramUsername: string | null;
  role: UserRole;
  department: string | null;
  position: string | null;
  /** ISO date. */
  hiredAt: string | null;
  status: UserStatus;
};

export function getCurrentUser() {
  return apiClient<CurrentUserDto>("/users/me");
}

export const currentUserQueries = {
  all: () => ["current-user"] as const,
  me: () =>
    queryOptions({
      queryKey: [...currentUserQueries.all(), "me"],
      queryFn: getCurrentUser,
      retry: false,
    }),
};
