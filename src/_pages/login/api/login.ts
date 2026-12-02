import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, sessionQueries, type AuthUserDto } from "@/shared/api";
import { setAccessToken } from "@/shared/auth";
import type { LoginFormValues } from "../model/login-form";

/**
 * POST /api/v1/auth/login (backend handoff §4). Also sets the `tp_refresh` httpOnly cookie.
 * Errors: 401 for every failed login, 400 for missing/extra fields, 429 when rate-limited.
 */
export type LoginResponseDto = {
  accessToken: string;
  tokenType: "Bearer";
  /** Seconds. */
  expiresIn: number;
  user: AuthUserDto;
};

export function login({ username, password }: LoginFormValues) {
  // Send only documented fields — the backend rejects unknown ones with 400.
  return apiClient<LoginResponseDto>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: ({ accessToken, user }) => {
      setAccessToken(accessToken);
      queryClient.setQueryData(sessionQueries.current().queryKey, user);
    },
  });
}
