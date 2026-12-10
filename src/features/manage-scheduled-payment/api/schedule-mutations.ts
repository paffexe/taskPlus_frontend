import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  linkIncome,
  scheduleQueries,
  type OrderSchedule,
  type PlannedCard,
} from "@/entities/scheduled-payment";
import type { PaymentStage } from "@/entities/transaction";
import { TRANSACTIONS_QUERY_KEY, apiClient } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** When it is due: exactly one of the two (handoff §14). */
export type DueDto = { dueOn: string } | { afterAcceptanceDays: number };

/** POST /orders/:id/payment-schedule body. `amount` is in the order's currency. */
export type CreatePlannedDto = DueDto & { amount: string; stage: PaymentStage; note?: string };

/** PATCH /scheduled-payments/:id body: only what changed; `null` clears the note. */
export type UpdatePlannedDto = { amount?: string; stage?: PaymentStage; note?: string | null };

/** A schedule moves order summaries and lists with it: refresh all money queries. */
function refresh(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
}

function keepCard(queryClient: QueryClient, card: PlannedCard) {
  queryClient.setQueryData(scheduleQueries.detail(card.id).queryKey, card);
  return refresh(queryClient);
}

function keepSchedule(queryClient: QueryClient, schedule: OrderSchedule) {
  queryClient.setQueryData(scheduleQueries.ofOrder(schedule.orderId).queryKey, schedule);
  return refresh(queryClient);
}

function send<T = PlannedCard>(path: string, method: "POST" | "PATCH" | "PUT", body?: unknown) {
  return apiClient<T>(path, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

/** Needs `payment_schedule.create`; answers the order's schedule. */
export function useCreatePlanned(orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreatePlannedDto) =>
      send<OrderSchedule>(`/orders/${orderId}/payment-schedule`, "POST", dto),
    onSuccess: (schedule) => keepSchedule(queryClient, schedule),
  });
}

/** Amount, stage and note, in any state (`payment_schedule.update`). */
export function useUpdatePlanned(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdatePlannedDto) => send(`/scheduled-payments/${id}`, "PATCH", dto),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** PUT /scheduled-payments/:id/due — every move is kept in the card's `dueChanges`. */
export function useMoveDue(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: DueDto & { reason?: string }) =>
      send(`/scheduled-payments/${id}/due`, "PUT", dto),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Cancel by hand (a reason is required), or reopen. */
export function useCancelPlanned(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: { reason: string } | null) =>
      dto
        ? send(`/scheduled-payments/${id}/cancel`, "POST", dto)
        : send(`/scheduled-payments/${id}/reopen`, "POST"),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Links an income to a planned payment of its order, moves it, or unlinks it (`null`). */
export function useLinkIncome() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      transactionId,
      scheduledPaymentId,
    }: {
      transactionId: number;
      scheduledPaymentId: number | null;
    }) => linkIncome(transactionId, scheduledPaymentId),
    onSuccess: (schedule) => keepSchedule(queryClient, schedule),
  });
}

/** Archive, restore, or delete for good (archived only). */
export type PlannedAction = "archive" | "restore" | "delete";

export const plannedDoneMessages = (t: Translator): Record<PlannedAction, string> => ({
  archive: t("manageScheduledPayment.scheduleMutations.archive"),
  restore: t("manageScheduledPayment.scheduleMutations.restore"),
  delete: t("manageScheduledPayment.scheduleMutations.delete"),
});

/** Not tied to a component: also works from a row that disappears once the list reloads. */
export async function performPlannedAction(
  queryClient: QueryClient,
  id: number,
  action: PlannedAction,
): Promise<void> {
  const detailKey = scheduleQueries.detail(id).queryKey;
  if (action === "archive") {
    await apiClient<void>(`/scheduled-payments/${id}`, { method: "DELETE" });
  } else if (action === "restore") {
    queryClient.setQueryData(detailKey, await send(`/scheduled-payments/${id}/restore`, "POST"));
  } else {
    await apiClient<void>(`/scheduled-payments/${id}/permanent`, { method: "DELETE" });
    queryClient.removeQueries({ queryKey: detailKey });
  }
  await refresh(queryClient);
}
