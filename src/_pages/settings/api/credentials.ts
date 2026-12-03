import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EMPLOYEES_QUERY_KEY, apiClient } from "@/shared/api";

/** PUT /users/:id/credentials body (handoff §6). Confirm-password stays in the browser. */
export type SetCredentialsDto = { username: string; password: string };

/** The part of the returned employee card the page uses. */
type CredentialsResultDto = { id: number; fullName: string; username: string | null };

/**
 * Sets or changes an employee's web login (`users.manage_credentials`, not on yourself).
 * Ends all of the employee's sessions.
 */
export function useSetUserCredentials(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SetCredentialsDto) =>
      apiClient<CredentialsResultDto>(`/users/${id}/credentials`, {
        method: "PUT",
        body: JSON.stringify(dto),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY }),
  });
}

/** DELETE /users/:id/credentials → 204: the employee can no longer sign in to the site. */
export function useRemoveUserCredentials(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient<void>(`/users/${id}/credentials`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY }),
  });
}
