import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, sessionQueries, type AuthUserDto } from "@/shared/api";

export type UpdateCredentialsDto = {
  currentPassword: string;
  username?: string;
  newPassword?: string;
};

/**
 * PUT /users/me/credentials (handoff §6) — any signed-in user, 5 requests per minute.
 * A new password ends the user's other sessions; this one stays signed in.
 */
export function updateCredentials(dto: UpdateCredentialsDto) {
  return apiClient<{ username: string }>("/users/me/credentials", {
    method: "PUT",
    body: JSON.stringify(dto),
  });
}

export function useUpdateCredentials() {
  const queryClient = useQueryClient();
  const sessionKey = sessionQueries.current().queryKey;

  return useMutation({
    mutationFn: updateCredentials,
    onSuccess: ({ username }) => {
      // Show the new login right away (header, summary), then re-sync with /auth/me.
      queryClient.setQueryData<AuthUserDto | null>(sessionKey, (user) =>
        user ? { ...user, username } : user,
      );
      return queryClient.invalidateQueries({ queryKey: sessionKey });
    },
  });
}
