import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { setAccessToken } from "@/shared/auth";
import type { LoginFormValues } from "../model/login-form";

/**
 * Expected backend contract (to be confirmed with the API team):
 * POST /auth/login { login, password }
 *   → 200 { accessToken, user } and sets the refresh-token httpOnly cookie
 *   → 401 wrong credentials, 403 inactive account, 429 rate limited (TZ §8.1)
 */
export type LoginResponse = {
  accessToken: string;
  user: {
    id: string;
    fullName: string;
    role: string;
  };
};

export function login(values: LoginFormValues) {
  return apiClient<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(values),
  });
}

export function useLogin() {
  return useMutation({
    mutationFn: login,
    onSuccess: (data) => setAccessToken(data.accessToken),
  });
}
