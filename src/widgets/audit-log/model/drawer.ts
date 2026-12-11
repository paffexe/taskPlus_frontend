const WIDE_AT = 40;

/** A change too long for one little column in the drawer: it takes the whole line. */
export function isWideChange(before: string | null, after: string | null): boolean {
  return [before, after].filter(Boolean).join(" → ").length > WIDE_AT;
}

/**
 * Whether a row opens a drawer under it. It doesn't when its one short change (or nothing)
 * is already whole on the row's line.
 */
export function opensDrawer({
  count,
  hasReason,
  hasWide,
}: {
  count: number;
  hasReason: boolean;
  hasWide: boolean;
}): boolean {
  return count > 1 || hasReason || hasWide;
}
