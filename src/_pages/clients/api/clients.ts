import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { ArchivedFilter, ClientFilters } from "../model/client-filters";

/** Handoff §7. */
export type ClientRef = { id: number; name: string };

export type ContactView = {
  id: number;
  clientId: number;
  fullName: string;
  /** Always "+" and digits, e.g. "+998901234567". */
  phone: string;
  /** Without "@", lowercase. */
  telegramUsername: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
};

/** One row of GET /clients. */
export type ClientListItem = {
  id: number;
  name: string;
  /** The head company of a branch; `null` for a head company. */
  parent: ClientRef | null;
  note: string | null;
  /** Active ones. */
  contactsCount: number;
  branchesCount: number;
  createdAt: string;
  archivedAt: string | null;
};

/** GET /clients/:id, and the answer of create, edit and restore. */
export type ClientCard = {
  id: number;
  name: string;
  note: string | null;
  parent: ClientRef | null;
  /** Active branches, A→Z. */
  branches: (ClientRef & { contactsCount: number })[];
  /** Active contacts; for an archived client, the ones archived with it. */
  contacts: ContactView[];
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
};

export type ClientPage<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export const CLIENTS_PAGE_SIZE = 20;
export const CONTACTS_PAGE_SIZE = 20;
/** Head companies offered in the "Bosh kompaniya" picker at a time. */
const HEAD_PICKER_SIZE = 20;

/** Root query key of the clients module: every change invalidates it. */
export const CLIENTS_QUERY_KEY = ["clients"] as const;

/** GET /clients — filtered, sorted and paginated on the backend. */
export function getClients(filters: ClientFilters) {
  const query = new URLSearchParams({
    archived: filters.archived,
    sort: filters.sort,
    page: String(filters.page),
    pageSize: String(CLIENTS_PAGE_SIZE),
  });
  if (filters.search) query.set("search", filters.search);
  // `parentId` lists one company's branches; the type filter does not apply then.
  if (filters.parentId) query.set("parentId", String(filters.parentId));
  else if (filters.level !== "all") query.set("level", filters.level);
  return apiClient<ClientPage<ClientListItem>>(`/clients?${query}`);
}

/** Active head companies by name, for picking a branch's company. */
export function getHeadCompanies(search: string) {
  const query = new URLSearchParams({
    level: "head",
    archived: "false",
    sort: "name",
    pageSize: String(HEAD_PICKER_SIZE),
  });
  if (search) query.set("search", search);
  return apiClient<ClientPage<ClientListItem>>(`/clients?${query}`);
}

/** GET /clients/:id — archived clients too. */
export function getClient(id: number) {
  return apiClient<ClientCard>(`/clients/${id}`);
}

/** GET /clients/:id/contacts — A→Z. */
export function getContacts(clientId: number, archived: ArchivedFilter, page: number) {
  const query = new URLSearchParams({
    archived,
    page: String(page),
    pageSize: String(CONTACTS_PAGE_SIZE),
  });
  return apiClient<ClientPage<ContactView>>(`/clients/${clientId}/contacts?${query}`);
}

export const clientsQueries = {
  all: () => CLIENTS_QUERY_KEY,
  lists: () => [...clientsQueries.all(), "list"] as const,
  list: (filters: ClientFilters) =>
    queryOptions({
      queryKey: [...clientsQueries.lists(), filters],
      queryFn: () => getClients(filters),
      // Keep the current page on screen while the next one (or a new filter) loads.
      placeholderData: keepPreviousData,
    }),
  heads: (search: string) =>
    queryOptions({
      queryKey: [...clientsQueries.all(), "heads", search],
      queryFn: () => getHeadCompanies(search),
      placeholderData: keepPreviousData,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...clientsQueries.all(), "detail", id],
      queryFn: () => getClient(id),
    }),
  contacts: (clientId: number, archived: ArchivedFilter, page: number) =>
    queryOptions({
      queryKey: [...clientsQueries.all(), "contacts", clientId, archived, page],
      queryFn: () => getContacts(clientId, archived, page),
      placeholderData: keepPreviousData,
    }),
};
