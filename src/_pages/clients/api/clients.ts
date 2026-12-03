import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import type { ClientFilters } from "../model/client-filters";
import type { ContactFilters } from "../model/contact-filters";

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

/** One row of GET /clients/contacts (the contacts page): the contact and its company. */
export type ContactListItem = ContactView & {
  /** Its company; `parent` is the head company of a branch. */
  client: ClientRef & { parent: ClientRef | null; archivedAt: string | null };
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
  /** Active branches, by id. */
  branches: (ClientRef & { contactsCount: number })[];
  /** Active contacts, by id; for an archived client, the ones archived with it. */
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
/** Companies offered in a company picker at a time. */
const PICKER_SIZE = 20;

/** Root query key of the clients module: every change invalidates it. */
export const CLIENTS_QUERY_KEY = ["clients"] as const;

/** GET /clients — filtered, sorted and paginated on the backend. */
export function getClients(filters: ClientFilters) {
  const query = new URLSearchParams({
    archived: filters.archived,
    sort: filters.sort.field,
    order: filters.sort.order,
    page: String(filters.page),
    pageSize: String(CLIENTS_PAGE_SIZE),
  });
  if (filters.search) query.set("search", filters.search);
  // `parentId` lists one company's branches; the type filter does not apply then.
  if (filters.parentId) query.set("parentId", String(filters.parentId));
  else if (filters.level !== "all") query.set("level", filters.level);
  return apiClient<ClientPage<ClientListItem>>(`/clients?${query}`);
}

/** Which companies a picker offers: head companies only (a branch's company), or any. */
export type PickerLevel = "head" | "all";

/** Active companies by name, for a company picker. */
export function getPickerCompanies(search: string, level: PickerLevel) {
  const query = new URLSearchParams({
    level,
    archived: "false",
    sort: "name",
    pageSize: String(PICKER_SIZE),
  });
  if (search) query.set("search", search);
  return apiClient<ClientPage<ClientListItem>>(`/clients?${query}`);
}

/** GET /clients/:id — archived clients too. */
export function getClient(id: number) {
  return apiClient<ClientCard>(`/clients/${id}`);
}

/** GET /clients/contacts — every company's contacts, filtered and paged on the backend. */
export function getAllContacts(filters: ContactFilters) {
  const query = new URLSearchParams({
    archived: filters.archived,
    sort: filters.sort.field,
    order: filters.sort.order,
    page: String(filters.page),
    pageSize: String(CONTACTS_PAGE_SIZE),
  });
  if (filters.search) query.set("search", filters.search);
  if (filters.clientId) query.set("clientId", String(filters.clientId));
  return apiClient<ClientPage<ContactListItem>>(`/clients/contacts?${query}`);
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
  picker: (search: string, level: PickerLevel) =>
    queryOptions({
      queryKey: [...clientsQueries.all(), "picker", level, search],
      queryFn: () => getPickerCompanies(search, level),
      placeholderData: keepPreviousData,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...clientsQueries.all(), "detail", id],
      queryFn: () => getClient(id),
    }),
  contacts: (filters: ContactFilters) =>
    queryOptions({
      queryKey: [...clientsQueries.all(), "contacts", filters],
      queryFn: () => getAllContacts(filters),
      placeholderData: keepPreviousData,
    }),
};
