export type SortOrder = "asc" | "desc";

/** A table's order: one column, one direction. */
export type SortState<F extends string = string> = { field: F; order: SortOrder };

/** Every backend list's own order (handoff §2): by id, oldest record first. */
export const ID_ASC = { field: "id", order: "asc" } as const satisfies SortState<"id">;

export function isSameSort(a: SortState, b: SortState): boolean {
  return a.field === b.field && a.order === b.order;
}

/**
 * The order after clicking `field`'s header, as in Ant Design: ascending, then descending,
 * then back to `fallback` (the list's default order).
 */
export function nextSort<F extends string>(
  current: SortState<F>,
  field: F,
  fallback: SortState<F>,
): SortState<F> {
  if (current.field !== field) return { field, order: "asc" };
  if (current.order === "asc") return { field, order: "desc" };
  // Descending on the default column: the default is the other direction.
  return fallback.field === field ? { field, order: "asc" } : fallback;
}

/** `?sort=&order=` from the URL; anything unknown gives `fallback`. */
export function parseSort<F extends string>(
  params: URLSearchParams,
  fields: readonly F[],
  fallback: SortState<F>,
): SortState<F> {
  const field = params.get("sort") as F | null;
  if (!field || !fields.includes(field)) return fallback;
  return { field, order: params.get("order") === "desc" ? "desc" : "asc" };
}

/** Writes `sort` into `params`, leaving the default order out of the URL. */
export function writeSort<F extends string>(
  params: URLSearchParams,
  sort: SortState<F>,
  fallback: SortState<F>,
): void {
  if (isSameSort(sort, fallback)) return;
  params.set("sort", sort.field);
  if (sort.order === "desc") params.set("order", "desc");
}

/** Sorts a list that is all on the page (not paged by the backend). Ties keep their order. */
export function sortRows<T, F extends string>(
  rows: readonly T[],
  sort: SortState<F>,
  valueOf: Record<F, (row: T) => string | number>,
): T[] {
  const read = valueOf[sort.field];
  const direction = sort.order === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = read(a);
    const y = read(b);
    const diff =
      typeof x === "string" && typeof y === "string"
        ? x.localeCompare(y, "uz")
        : Number(x) - Number(y);
    return diff * direction;
  });
}
