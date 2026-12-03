import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { clientsQueries, type ClientCard, type ContactView } from "./clients";

export type NewContactDto = { fullName: string; phone: string; telegramUsername?: string | null };

/** POST /clients body. Up to 50 contacts, all saved together with the client. */
export type CreateClientDto = {
  name: string;
  parentId?: number;
  note?: string;
  contacts?: NewContactDto[];
};

/** PATCH /clients/:id body: only what changed. `note: null` clears it, `parentId: null` makes a head company. */
export type UpdateClientDto = { name?: string; note?: string | null; parentId?: number | null };

/** PATCH /clients/contacts/:id body. `telegramUsername: null` clears it. */
export type UpdateContactDto = {
  fullName?: string;
  phone?: string;
  telegramUsername?: string | null;
};

/** Client data shows in lists, cards and the head-company picker: refresh all of it. */
function refreshClients(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: clientsQueries.all() });
}

/** Needs `clients.create`. */
export function useCreateClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateClientDto) =>
      apiClient<ClientCard>("/clients", { method: "POST", body: JSON.stringify(dto) }),
    onSuccess: (card) => {
      queryClient.setQueryData(clientsQueries.detail(card.id).queryKey, card);
      return refreshClients(queryClient);
    },
  });
}

/** Needs `clients.update`. */
export function useUpdateClient(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateClientDto) =>
      apiClient<ClientCard>(`/clients/${id}`, { method: "PATCH", body: JSON.stringify(dto) }),
    onSuccess: (card) => {
      queryClient.setQueryData(clientsQueries.detail(card.id).queryKey, card);
      return refreshClients(queryClient);
    },
  });
}

/** Archive (with its active contacts), restore, or delete for good (archived, no branches). */
export type ClientAction = "archive" | "restore" | "delete";

/**
 * Runs the action and refreshes the cache. Not tied to a component, so it also works from a
 * table row that disappears once the list reloads (e.g. "undo" in a toast after archiving).
 */
export async function performClientAction(
  queryClient: QueryClient,
  id: number,
  action: ClientAction,
): Promise<void> {
  const detailKey = clientsQueries.detail(id).queryKey;
  if (action === "archive") {
    await apiClient<void>(`/clients/${id}`, { method: "DELETE" }); // clients.archive → 204
  } else if (action === "restore") {
    const card = await apiClient<ClientCard>(`/clients/${id}/restore`, { method: "POST" });
    queryClient.setQueryData(detailKey, card);
  } else {
    await apiClient<void>(`/clients/${id}/permanent`, { method: "DELETE" }); // clients.hard_delete
    queryClient.removeQueries({ queryKey: detailKey });
  }
  await refreshClients(queryClient);
}

export function useClientAction(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: ClientAction) => performClientAction(queryClient, id, action),
  });
}

/** POST /clients/:id/contacts — needs `clients.update`. */
export function useCreateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ clientId, dto }: { clientId: number; dto: NewContactDto }) =>
      apiClient<ContactView>(`/clients/${clientId}/contacts`, {
        method: "POST",
        body: JSON.stringify(dto),
      }),
    onSuccess: () => refreshClients(queryClient),
  });
}

/** PATCH /clients/contacts/:id — the contact's own id. */
export function useUpdateContact(contactId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateContactDto) =>
      apiClient<ContactView>(`/clients/contacts/${contactId}`, {
        method: "PATCH",
        body: JSON.stringify(dto),
      }),
    onSuccess: () => refreshClients(queryClient),
  });
}

export type ContactAction = "archive" | "restore" | "delete";

export async function performContactAction(
  queryClient: QueryClient,
  contactId: number,
  action: ContactAction,
): Promise<void> {
  const path = `/clients/contacts/${contactId}`;
  if (action === "archive") await apiClient<void>(path, { method: "DELETE" });
  else if (action === "restore")
    await apiClient<ContactView>(`${path}/restore`, { method: "POST" });
  else await apiClient<void>(`${path}/permanent`, { method: "DELETE" });
  await refreshClients(queryClient);
}
