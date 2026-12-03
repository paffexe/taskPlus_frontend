import { ID_ASC, parseSort, writeSort, type SortState } from "@/shared/lib/sorting";

export type ArchivedFilter = "false" | "true" | "all";
export type ClientLevel = "all" | "head" | "branch";

/** Columns GET /clients sorts by. */
export const CLIENT_SORT_FIELDS = ["id", "name", "createdAt"] as const;
export type ClientSortField = (typeof CLIENT_SORT_FIELDS)[number];
/** The backend's own order: by id, oldest first (a head company before its branches). */
export const DEFAULT_CLIENT_SORT: SortState<ClientSortField> = ID_ASC;

/**
 * List filters, kept in the URL (`?q=&level=&parent=&manager=&archived=&sort=&order=&page=`) so
 * they survive reloads and can be linked to (a company's "3 ta filial").
 */
export type ClientFilters = {
  search: string;
  level: ClientLevel;
  /** Only this head company's branches. */
  parentId: number | null;
  /** Only companies this employee is the responsible manager of. */
  managerId: number | null;
  archived: ArchivedFilter;
  sort: SortState<ClientSortField>;
  page: number;
};

export const defaultClientFilters: ClientFilters = {
  search: "",
  level: "all",
  parentId: null,
  managerId: null,
  archived: "false",
  sort: DEFAULT_CLIENT_SORT,
  page: 1,
};

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
};

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseClientFilters(params: URLSearchParams): ClientFilters {
  const level = params.get("level");
  const archived = params.get("archived");
  const parentId = positiveInt(params.get("parent"));
  return {
    search: params.get("q")?.trim().slice(0, 100) ?? "",
    level: !parentId && (level === "head" || level === "branch") ? level : "all",
    parentId,
    managerId: positiveInt(params.get("manager")),
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: parseSort(params, CLIENT_SORT_FIELDS, DEFAULT_CLIENT_SORT),
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeClientFilters(filters: ClientFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("q", filters.search);
  if (filters.parentId) params.set("parent", String(filters.parentId));
  else if (filters.level !== "all") params.set("level", filters.level);
  if (filters.managerId) params.set("manager", String(filters.managerId));
  if (filters.archived !== "false") params.set("archived", filters.archived);
  writeSort(params, filters.sort, DEFAULT_CLIENT_SORT);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/** Search and filters, not the order: "Tozalash" keeps the column the table is sorted by. */
export function hasActiveFilters(filters: ClientFilters): boolean {
  return !!(
    filters.search ||
    filters.level !== "all" ||
    filters.parentId ||
    filters.managerId ||
    filters.archived !== "false"
  );
}

/** A company's branches in the list: /clients?parent=12 (with the archived ones if asked). */
export function branchesQuery(parentId: number, archived: ArchivedFilter = "false"): string {
  return serializeClientFilters({ ...defaultClientFilters, parentId, archived });
}
