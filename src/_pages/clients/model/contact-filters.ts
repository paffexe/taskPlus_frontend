import { ID_ASC, parseSort, writeSort, type SortState } from "@/shared/lib/sorting";
import type { ArchivedFilter } from "./client-filters";

/** Columns GET /clients/contacts sorts by. */
export const CONTACT_SORT_FIELDS = ["id", "fullName", "createdAt"] as const;
export type ContactSortField = (typeof CONTACT_SORT_FIELDS)[number];
export const DEFAULT_CONTACT_SORT: SortState<ContactSortField> = ID_ASC;

/**
 * Contacts page filters, kept in the URL (`?q=&client=&archived=&sort=&order=&page=`) so they
 * survive reloads and a company card can link to its own contacts.
 */
export type ContactFilters = {
  /** Contact name, phone, @username, or the company / head company name. */
  search: string;
  /** Only this company's own contacts (not its branches'). */
  clientId: number | null;
  archived: ArchivedFilter;
  sort: SortState<ContactSortField>;
  page: number;
};

export const defaultContactFilters: ContactFilters = {
  search: "",
  clientId: null,
  archived: "false",
  sort: DEFAULT_CONTACT_SORT,
  page: 1,
};

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
};

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseContactFilters(params: URLSearchParams): ContactFilters {
  const archived = params.get("archived");
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    clientId: positiveInt(params.get("client")),
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: parseSort(params, CONTACT_SORT_FIELDS, DEFAULT_CONTACT_SORT),
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeContactFilters(filters: Partial<ContactFilters>): string {
  const { search, clientId, archived, sort, page } = { ...defaultContactFilters, ...filters };
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (clientId) params.set("client", String(clientId));
  if (archived !== "false") params.set("archived", archived);
  writeSort(params, sort, DEFAULT_CONTACT_SORT);
  if (page > 1) params.set("page", String(page));
  return params.toString();
}

/** Search and filters, not the order: "Tozalash" keeps the column the table is sorted by. */
export function hasActiveContactFilters(filters: ContactFilters): boolean {
  return !!(filters.search || filters.clientId || filters.archived !== "false");
}
