import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { usersQueries, type UserCardDto } from "./users";

/** PUT /users/:id/credentials body (handoff §6). Confirm-password stays in the browser. */
export type SetCredentialsDto = { username: string; password: string };

/**
 * Sets or changes an employee's web login (`users.manage_credentials`, not on yourself).
 * Ends all of the employee's sessions.
 */
export function useSetUserCredentials(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SetCredentialsDto) =>
      apiClient<UserCardDto>(`/users/${id}/credentials`, {
        method: "PUT",
        body: JSON.stringify(dto),
      }),
    onSuccess: (card) => {
      queryClient.setQueryData(usersQueries.detail(id).queryKey, card);
      void queryClient.invalidateQueries({ queryKey: usersQueries.lists() });
    },
  });
}

/** DELETE /users/:id/credentials → 204: the employee can no longer sign in to the site. */
export function useRemoveUserCredentials(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient<void>(`/users/${id}/credentials`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersQueries.detail(id).queryKey });
      void queryClient.invalidateQueries({ queryKey: usersQueries.lists() });
    },
  });
}
