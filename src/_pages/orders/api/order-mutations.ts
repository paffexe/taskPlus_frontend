import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  orderQueries,
  reassignOrders,
  type OrderCard,
  type OrderStatus,
  type ReassignOrdersDto,
  type WorkType,
} from "@/entities/order";
import {
  CHANGE_REQUESTS_QUERY_KEY,
  CLIENTS_QUERY_KEY,
  ORDERS_QUERY_KEY,
  PROJECTS_QUERY_KEY,
  SERVICES_QUERY_KEY,
  TRANSACTIONS_QUERY_KEY,
  apiClient,
} from "@/shared/api";
import type { Currency } from "@/shared/lib/money";

/** POST /orders body (handoff §10). No `managerId`: the project's; no `agreedAt`: today. */
export type CreateOrderDto = {
  projectId: number;
  serviceId: number;
  workType: WorkType;
  moduleName: string;
  soldById: number;
  agreedAmount: string;
  currency: Currency;
  managerId?: number;
  agreedAt?: string;
  startedAt?: string;
  deadline?: string;
  note?: string;
};

/**
 * PATCH /orders/:id body: only what changed. `null` clears `startedAt`, `deadline` and `note`.
 * The amount and currency go together, and only with `orders.read_amounts`.
 */
export type UpdateOrderDto = {
  projectId?: number;
  serviceId?: number;
  workType?: WorkType;
  moduleName?: string;
  soldById?: number;
  agreedAmount?: string;
  currency?: Currency;
  agreedAt?: string;
  startedAt?: string | null;
  deadline?: string | null;
  deliveredAt?: string;
  acceptedAt?: string;
  note?: string | null;
};

/** POST /orders/:id/status body. `date` only for Delivered and Accepted. */
export type OrderStatusDto = { status: OrderStatus; date?: string; reason?: string };

/** PUT /orders/:id/team body: the whole team. */
export type OrderTeamDto = { members: { userId: number; partIds: number[] }[] };

/**
 * Orders show on their own pages, on project pages, and block deleting their project, client,
 * service and people for good: refresh all of it.
 */
function refreshOrders(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: SERVICES_QUERY_KEY }),
  ]);
}

function keepCard(queryClient: QueryClient, card: OrderCard) {
  queryClient.setQueryData(orderQueries.detail(card.id).queryKey, card);
  // A new amount or manager changes what is owed and how payments are split.
  void queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
  // The request it was made from shows its status.
  void queryClient.invalidateQueries({ queryKey: CHANGE_REQUESTS_QUERY_KEY });
  return queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
}

/** Needs `orders.create` and `orders.read_amounts`. */
export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateOrderDto) =>
      apiClient<OrderCard>("/orders", { method: "POST", body: JSON.stringify(dto) }),
    onSuccess: async (card) => {
      queryClient.setQueryData(orderQueries.detail(card.id).queryKey, card);
      await refreshOrders(queryClient);
    },
  });
}

/** Needs `orders.update`. */
export function useUpdateOrder(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateOrderDto) =>
      apiClient<OrderCard>(`/orders/${id}`, { method: "PATCH", body: JSON.stringify(dto) }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** POST /orders/:id/status — not tied to one order, so the kanban board can move any card. */
export function useMoveOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...dto }: OrderStatusDto & { id: number }) =>
      apiClient<OrderCard>(`/orders/${id}/status`, {
        method: "POST",
        body: JSON.stringify(dto),
      }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** PUT /orders/:id/manager — an order always has one. */
export function useSetOrderManager(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ managerId, reason }: { managerId: number; reason?: string }) =>
      apiClient<OrderCard>(`/orders/${id}/manager`, {
        method: "PUT",
        body: JSON.stringify(reason ? { managerId, reason } : { managerId }),
      }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** POST /orders/reassign-manager: all (or one project's / client's) open orders of a manager. */
export function useReassignOrders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ReassignOrdersDto) => reassignOrders(dto),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY }),
  });
}

/** PUT /orders/:id/team (`orders.assign`). */
export function useSetOrderTeam(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: OrderTeamDto) =>
      apiClient<OrderCard>(`/orders/${id}/team`, { method: "PUT", body: JSON.stringify(dto) }),
    // A removed person may now be deletable for good: employee pages refresh on their own.
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Archive, restore, or delete for good (archived only). */
export type OrderAction = "archive" | "restore" | "delete";

/** Not tied to a component: also works from a row that disappears once the list reloads. */
export async function performOrderAction(
  queryClient: QueryClient,
  id: number,
  action: OrderAction,
): Promise<void> {
  const detailKey = orderQueries.detail(id).queryKey;
  if (action === "archive") {
    await apiClient<void>(`/orders/${id}`, { method: "DELETE" });
  } else if (action === "restore") {
    const card = await apiClient<OrderCard>(`/orders/${id}/restore`, { method: "POST" });
    queryClient.setQueryData(detailKey, card);
  } else {
    await apiClient<void>(`/orders/${id}/permanent`, { method: "DELETE" });
    queryClient.removeQueries({ queryKey: detailKey });
  }
  await refreshOrders(queryClient);
}

export function useOrderAction(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: OrderAction) => performOrderAction(queryClient, id, action),
  });
}
