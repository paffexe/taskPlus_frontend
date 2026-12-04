import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { serviceQueries, type ServiceCard } from "@/entities/service";
import { SERVICES_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";

/** POST /services body. The price and its currency both, or neither. */
export type CreateServiceDto = {
  categoryId: number;
  name: string;
  description?: string;
  defaultPrice?: string;
  currency?: Currency;
};

/**
 * PATCH /services/:id body: only what changed. `description: null` clears it; the price goes
 * with its currency (`null` + `null` removes it).
 */
export type UpdateServiceDto = {
  categoryId?: number;
  name?: string;
  description?: string | null;
  defaultPrice?: string | null;
  currency?: Currency | null;
};

/** Services show in the list and in category counts: refresh the whole catalogue. */
function refreshServices(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: SERVICES_QUERY_KEY });
}

function keepCard(queryClient: QueryClient, card: ServiceCard) {
  queryClient.setQueryData(serviceQueries.detail(card.id).queryKey, card);
  return refreshServices(queryClient);
}

/** Needs `services.create`. */
export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateServiceDto) =>
      apiClient<ServiceCard>("/services", { method: "POST", body: JSON.stringify(dto) }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Needs `services.update`. */
export function useUpdateService(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateServiceDto) =>
      apiClient<ServiceCard>(`/services/${id}`, { method: "PATCH", body: JSON.stringify(dto) }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Archive, restore (`services.archive`), or delete for good (archived only, `services.hard_delete`). */
export type ServiceAction = "archive" | "restore" | "delete";

/** Not tied to a component: also works from a row that disappears once the list reloads. */
export async function performServiceAction(
  queryClient: QueryClient,
  id: number,
  action: ServiceAction,
): Promise<void> {
  const detailKey = serviceQueries.detail(id).queryKey;
  if (action === "archive") {
    await apiClient<void>(`/services/${id}`, { method: "DELETE" });
  } else if (action === "restore") {
    const card = await apiClient<ServiceCard>(`/services/${id}/restore`, { method: "POST" });
    queryClient.setQueryData(detailKey, card);
  } else {
    await apiClient<void>(`/services/${id}/permanent`, { method: "DELETE" });
    queryClient.removeQueries({ queryKey: detailKey });
  }
  await refreshServices(queryClient);
}
