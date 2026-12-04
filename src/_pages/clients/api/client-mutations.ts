import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { reassignProjects } from "@/entities/project";
import { PROJECTS_QUERY_KEY, apiClient } from "@/shared/api";
import {
  clientsQueries,
  type ClientCard,
  type ClientListItem,
  type ClientPage,
  type ContactView,
} from "./clients";

export type NewContactDto = { fullName: string; phone: string; telegramUsername?: string | null };

/** POST /clients body. Up to 50 contacts, all saved together with the client. */
export type CreateClientDto = {
  name: string;
  parentId?: number;
  note?: string;
  /** `null`: no manager. Left out, a branch gets its head company's manager. */
  managerId?: number | null;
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

/** Projects show their client's name and archive state. */
function refreshClientsAndProjects(queryClient: QueryClient) {
  return Promise.all([
    refreshClients(queryClient),
    queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
  ]);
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
      // Not awaited: the edit form may still have to change the manager, and the card is
      // already up to date; the lists refresh in the background.
      void refreshClientsAndProjects(queryClient);
    },
  });
}

export type SetClientManagerInput = {
  /** `null` clears it. */
  managerId: number | null;
  reason?: string;
  /**
   * Also move this client's own active projects of the old manager to the new one
   * (POST /projects/reassign-manager, a second call after the manager is set).
   */
  moveProjectsFrom?: number;
};

/** What happened: the client's new card, and how many projects moved (if asked). */
export type SetClientManagerResult = {
  card: ClientCard;
  moved: number | null;
  /** The manager was set but moving the projects failed: it can be retried from the card. */
  moveError: unknown;
};

/**
 * PUT /clients/:id/manager (needs `clients.update`). Puts the answer in the card and the rows
 * already loaded, so a table shows it at once; the lists refresh in the background. Not tied
 * to a component: "undo" in a toast still works once the row is gone.
 */
export async function setClientManager(
  queryClient: QueryClient,
  id: number,
  { managerId, reason }: { managerId: number | null; reason?: string },
): Promise<ClientCard> {
  const body: { managerId: number | null; reason?: string } = { managerId };
  if (reason) body.reason = reason;
  try {
    const card = await apiClient<ClientCard>(`/clients/${id}/manager`, {
      method: "PUT",
      body: JSON.stringify(body),
    });
    queryClient.setQueryData(clientsQueries.detail(id).queryKey, card);
    queryClient.setQueriesData<ClientPage<ClientListItem>>(
      { queryKey: clientsQueries.lists() },
      (page) =>
        page && {
          ...page,
          items: page.items.map((item) =>
            item.id === id ? { ...item, manager: card.manager } : item,
          ),
        },
    );
    return card;
  } finally {
    void refreshClientsAndProjects(queryClient);
  }
}

/** `setClientManager`, then the projects if asked. */
export function useSetClientManager(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      managerId,
      reason,
      moveProjectsFrom,
    }: SetClientManagerInput): Promise<SetClientManagerResult> => {
      const card = await setClientManager(queryClient, id, { managerId, reason });
      if (!moveProjectsFrom || managerId === null || moveProjectsFrom === managerId) {
        return { card, moved: null, moveError: null };
      }
      try {
        const { moved } = await reassignProjects({
          fromManagerId: moveProjectsFrom,
          toManagerId: managerId,
          clientId: id,
          ...(reason ? { reason } : {}),
        });
        return { card, moved, moveError: null };
      } catch (moveError) {
        return { card, moved: null, moveError };
      } finally {
        // The projects list shows each project's manager.
        void queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY });
      }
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
  // A client's projects are archived and restored with it.
  await refreshClientsAndProjects(queryClient);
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
