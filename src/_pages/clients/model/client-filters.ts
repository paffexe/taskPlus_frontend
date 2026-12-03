export type ArchivedFilter = "false" | "true" | "all";
export type ClientLevel = "all" | "head" | "branch";
/** Newest first, or by name A→Z (the backend's default order for each). */
export type ClientSort = "createdAt" | "name";

/**
 * List filters, kept in the URL (`?q=&level=&parent=&archived=&sort=&page=`) so they survive
 * reloads and can be linked to (a company's "3 ta filial").
 */
export type ClientFilters = {
  search: string;
  level: ClientLevel;
  /** Only this head company's branches. */
  parentId: number | null;
  archived: ArchivedFilter;
  sort: ClientSort;
  page: number;
};

export const defaultClientFilters: ClientFilters = {
  search: "",
  level: "all",
  parentId: null,
  archived: "false",
  sort: "createdAt",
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
    archived: archived === "true" || archived === "all" ? archived : "false",
    sort: params.get("sort") === "name" ? "name" : "createdAt",
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeClientFilters(filters: ClientFilters): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("q", filters.search);
  if (filters.parentId) params.set("parent", String(filters.parentId));
  else if (filters.level !== "all") params.set("level", filters.level);
  if (filters.archived !== "false") params.set("archived", filters.archived);
  if (filters.sort !== "createdAt") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

export function hasActiveFilters(filters: ClientFilters): boolean {
  return !!(
    filters.search ||
    filters.level !== "all" ||
    filters.parentId ||
    filters.archived !== "false" ||
    filters.sort !== "createdAt"
  );
}

/** A company's branches in the list: /clients?parent=12 (with the archived ones if asked). */
export function branchesQuery(parentId: number, archived: ArchivedFilter = "false"): string {
  return serializeClientFilters({ ...defaultClientFilters, parentId, archived });
}
