import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  reassignRequests,
  requestQueries,
  type ReassignRequestsDto,
  type RequestCard,
  type RequestStatus,
} from "@/entities/change-request";
import { CHANGE_REQUESTS_QUERY_KEY, ORDERS_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";
import type { Translator } from "@/shared/i18n";

/** POST /change-requests body (handoff §13). No `managerId`: the project's; no `receivedOn`: today. */
export type CreateRequestDto = {
  projectId: number;
  title: string;
  description?: string;
  moduleName?: string;
  requestedBy?: string;
  receivedOn?: string;
  deadline?: string;
  managerId?: number;
  /** Also needs `change_requests.assign`. */
  assigneeId?: number;
};

/** PATCH /change-requests/:id body: only what changed; `null` clears. */
export type UpdateRequestDto = {
  projectId?: number;
  title?: string;
  description?: string | null;
  moduleName?: string | null;
  requestedBy?: string | null;
  receivedOn?: string;
  deadline?: string | null;
  /** Only while done. */
  doneOn?: string;
};

/** POST /change-requests/:id/status body. `date` only for Done. */
export type RequestStatusDto = { status: RequestStatus; reason?: string; date?: string };

/** POST /change-requests/:id/order body: the new order, without its project and work type. */
export type ConvertRequestDto = {
  serviceId: number;
  agreedAmount: string;
  currency: Currency;
  moduleName: string;
  managerId?: number;
  soldById?: number;
  agreedAt?: string;
  startedAt?: string;
  /** `null`: none (not sent = the request's). */
  deadline: string | null;
  note?: string;
  /** Required while the request's assignee is active; else must not be sent. */
  partIds?: number[];
};

function refresh(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: CHANGE_REQUESTS_QUERY_KEY });
}

function keepCard(queryClient: QueryClient, card: RequestCard) {
  queryClient.setQueryData(requestQueries.detail(card.id).queryKey, card);
  return refresh(queryClient);
}

function send(path: string, method: "POST" | "PATCH" | "PUT", body?: unknown) {
  return apiClient<RequestCard>(`/change-requests${path}`, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

/** Needs `change_requests.create`. */
export function useCreateRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateRequestDto) => send("", "POST", dto),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Needs `change_requests.update`. */
export function useUpdateRequest(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateRequestDto) => send(`/${id}`, "PATCH", dto),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Not tied to one request, so a list's rows can share it. */
export function useMoveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...dto }: RequestStatusDto & { id: number }) =>
      send(`/${id}/status`, "POST", dto),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** PUT /change-requests/:id/assignee (`change_requests.assign`); `null` = nobody. */
export function useSetRequestAssignee(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: { assigneeId: number | null; reason?: string }) =>
      send(`/${id}/assignee`, "PUT", dto),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** PUT /change-requests/:id/manager — a request always has one. */
export function useSetRequestManager(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: { managerId: number; reason?: string }) => send(`/${id}/manager`, "PUT", dto),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Every open request of one manager to another. */
export function useReassignRequests() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ReassignRequestsDto) => reassignRequests(dto),
    onSettled: () => refresh(queryClient),
  });
}

/** Turns the request into an order; the answer's `order` names it. */
export function useConvertRequest(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ConvertRequestDto) => send(`/${id}/order`, "POST", dto),
    onSuccess: (card) => {
      void queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
      return keepCard(queryClient, card);
    },
  });
}

/** Archive, restore, or delete for good (archived only). */
export type RequestAction = "archive" | "restore" | "delete";

export const requestDoneMessages = (t: Translator): Record<RequestAction, string> => ({
  archive: t("changeRequests.requestMutations.archive"),
  restore: t("changeRequests.requestMutations.restore"),
  delete: t("changeRequests.requestMutations.delete"),
});

/** Not tied to a component: also works from a row that disappears once the list reloads. */
export async function performRequestAction(
  queryClient: QueryClient,
  id: number,
  action: RequestAction,
): Promise<void> {
  const detailKey = requestQueries.detail(id).queryKey;
  if (action === "archive") {
    await apiClient<void>(`/change-requests/${id}`, { method: "DELETE" });
  } else if (action === "restore") {
    queryClient.setQueryData(detailKey, await send(`/${id}/restore`, "POST"));
  } else {
    await apiClient<void>(`/change-requests/${id}/permanent`, { method: "DELETE" });
    queryClient.removeQueries({ queryKey: detailKey });
  }
  await refresh(queryClient);
}

export function useRequestAction(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: RequestAction) => performRequestAction(queryClient, id, action),
  });
}
