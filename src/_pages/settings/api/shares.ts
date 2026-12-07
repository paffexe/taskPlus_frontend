import { useMutation, useQueryClient } from "@tanstack/react-query";
import { shareQueries, type ShareBody, type ShareEmployee } from "@/entities/share";
import { TRANSACTIONS_QUERY_KEY, apiClient } from "@/shared/api";

/** PUT /shares/employees/:id (`shares.manage`): an employee's usual share. */
export function useSetEmployeeShare() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, body }: { userId: number; body: ShareBody }) =>
      apiClient<ShareEmployee>(`/shares/employees/${userId}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      // It also applies on every order without a share of its own, and to their draft payments.
      void queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: shareQueries.orders() });
      return queryClient.invalidateQueries({ queryKey: shareQueries.employeeLists() });
    },
  });
}
