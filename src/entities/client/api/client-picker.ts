import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { CLIENTS_QUERY_KEY, apiClient } from "@/shared/api";
import type { ManagerRef } from "@/entities/manager/@x/client";

/** A client company named somewhere else: its id and name (handoff §7). */
export type ClientRef = { id: number; name: string };

/** What a company picker knows about each company (a GET /clients row). */
export type ClientPickerItem = ClientRef & {
  /** The head company of a branch. */
  parent: ClientRef | null;
  manager: ManagerRef | null;
};

/** Which companies a picker offers: head companies only (a branch's company), or any. */
export type PickerLevel = "head" | "all";

/** Companies offered at a time; more are found by typing. */
const PICKER_SIZE = 20;

type PickerPage = { items: ClientPickerItem[]; total: number };

/** Active companies by name. */
function getPickerCompanies(search: string, level: PickerLevel) {
  const query = new URLSearchParams({
    level,
    archived: "false",
    sort: "name",
    pageSize: String(PICKER_SIZE),
  });
  if (search) query.set("search", search);
  return apiClient<PickerPage>(`/clients?${query}`);
}

/** Under the clients key: any change to a client refreshes the pickers too. */
export const clientPickerQuery = (search: string, level: PickerLevel) =>
  queryOptions({
    queryKey: [...CLIENTS_QUERY_KEY, "picker", level, search],
    queryFn: () => getPickerCompanies(search, level),
    placeholderData: keepPreviousData,
  });

/**
 * One company's name, head company and manager (GET /clients/:id). Same key as the client
 * card, so the two share one request.
 */
export const clientRefQuery = (id: number) =>
  queryOptions({
    queryKey: [...CLIENTS_QUERY_KEY, "detail", id],
    queryFn: () => apiClient<ClientPickerItem & { archivedAt: string | null }>(`/clients/${id}`),
  });
