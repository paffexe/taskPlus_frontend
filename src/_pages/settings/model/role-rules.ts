import { SUPER_ADMIN_ROLE, type Actor } from "@/shared/auth";
import type { RoleDto } from "@/shared/api";

/** Whom the rules are checked for: the signed-in admin. */
export type RoleActor = Actor & { roleKeys: ReadonlySet<string> };

export function toRoleActor(user: { roles: string[] }, actor: Actor): RoleActor {
  return { ...actor, roleKeys: new Set(user.roles) };
}

/**
 * Why this role's permission set can't be edited by the actor, or null if it can
 * (the backend's rules, handoff §6). Name and description stay editable either way.
 */
export function rolePermissionsLockReason(actor: RoleActor, role: RoleDto): string | null {
  if (role.key === SUPER_ADMIN_ROLE) return "Super admin roli doim barcha ruxsatlarga ega.";
  if (actor.roleKeys.has(role.key)) {
    return "Bu rol sizda bor — uning ruxsatlarini boshqa administrator oʻzgartiradi.";
  }
  return null;
}

/** Why the role can't be archived now, or null if it can. */
export function roleArchiveLockReason(actor: RoleActor, role: RoleDto): string | null {
  if (role.isSystem) return "Tizim rolini arxivlab boʻlmaydi";
  if (actor.roleKeys.has(role.key)) return "Bu rol sizda bor — uni arxivlab boʻlmaydi";
  if (role.activeUserCount > 0) return "Avval rolni xodimlardan olib tashlang";
  return null;
}
