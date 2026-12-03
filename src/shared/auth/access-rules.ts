/**
 * What the signed-in admin may change in someone's access — the same rules the backend
 * enforces (handoff §6), used to disable checkboxes instead of failing on save.
 */
export type Actor = {
  isSuperAdmin: boolean;
  permissions: ReadonlySet<string>;
};

export const SUPER_ADMIN_ROLE = "super_admin";

export function toActor(user: { roles: string[]; permissions: string[] }): Actor {
  return {
    isSuperAdmin: user.roles.includes(SUPER_ADMIN_ROLE),
    permissions: new Set(user.permissions),
  };
}

/** Why a role can't be given or taken away by this actor, or null if it can. */
export function roleLockReason(
  actor: Actor,
  role: { key: string; permissions: readonly string[] },
): string | null {
  if (actor.isSuperAdmin) return null;
  if (role.key === SUPER_ADMIN_ROLE) return "Bu rolni faqat super admin bera oladi";
  // Rule 2: adding or removing a role changes all of its permissions.
  if (role.permissions.some((key) => !actor.permissions.has(key))) {
    return "Bu rolning ayrim ruxsatlari sizda yoʻq";
  }
  return null;
}

/** Rule 2: an extra permission can be given or taken away only if the actor holds it. */
export function canChangePermission(actor: Actor, key: string): boolean {
  return actor.isSuperAdmin || actor.permissions.has(key);
}
