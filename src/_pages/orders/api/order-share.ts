import { useMutation, useQueryClient } from "@tanstack/react-query";
import { shareQueries, type OrderShare, type ShareBody } from "@/entities/share";
import { apiClient } from "@/shared/api";

/**
 * An order's own share (`shares.manage`): PUT /orders/:id/manager-share, or DELETE (`null`)
 * so the manager's usual one applies again.
 */
export function useSetOrderShare(orderId: number) {
  const queryClient = useQueryClient();
  const { queryKey } = shareQueries.order(orderId);
  return useMutation({
    mutationFn: async (body: ShareBody | null) => {
      const path = `/orders/${orderId}/manager-share`;
      if (body) {
        return apiClient<OrderShare>(path, { method: "PUT", body: JSON.stringify(body) });
      }
      await apiClient<void>(path, { method: "DELETE" });
      return null;
    },
    onSuccess: async (share) => {
      if (share) queryClient.setQueryData(queryKey, share);
      else await queryClient.invalidateQueries({ queryKey });
    },
  });
}
