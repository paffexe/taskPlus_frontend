import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { PasswordFormValues } from "../model/password-form";

/** Expected contract: POST /auth/change-password { currentPassword, newPassword } → 204. */
export function changePassword({ currentPassword, newPassword }: PasswordFormValues) {
  return apiClient<void>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function useChangePassword() {
  return useMutation({ mutationFn: changePassword });
}
