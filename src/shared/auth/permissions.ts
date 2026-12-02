/**
 * Permission checks for showing/hiding UI (backend handoff §5). UX only — the backend
 * enforces every permission itself. Use permissions, never role names.
 *
 * Keys look like `<resource>.<action>` or `<resource>.<action>.<scope>` (`.all` / `.own`).
 */
export function hasPermission(permissions: readonly string[], key: string): boolean {
  return permissions.includes(key);
}

/** True when the user has the `.all` or the `.own` variant, e.g. base "orders.read". */
export function hasScopedPermission(permissions: readonly string[], base: string): boolean {
  return hasPermission(permissions, `${base}.all`) || hasPermission(permissions, `${base}.own`);
}
