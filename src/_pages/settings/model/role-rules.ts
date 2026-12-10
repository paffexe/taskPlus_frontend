import { SUPER_ADMIN_ROLE, type Actor } from "@/shared/auth";
import type { RoleDto } from "@/shared/api";
import type { Translator } from "@/shared/i18n";

/** Whom the rules are checked for: the signed-in admin. */
export type RoleActor = Actor & { roleKeys: ReadonlySet<string> };

export function toRoleActor(user: { roles: string[] }, actor: Actor): RoleActor {
  return { ...actor, roleKeys: new Set(user.roles) };
}

/**
 * Why this role's permission set can't be edited by the actor, or null if it can
 * (the backend's rules, handoff §6). Name and description stay editable either way.
 */
export function rolePermissionsLockReason(t: Translator, actor: RoleActor, role: RoleDto): string | null {
  if (role.key === SUPER_ADMIN_ROLE) return t("settings.roleRules.superAdminRoliDoim");
  if (actor.roleKeys.has(role.key)) {
    return t("settings.roleRules.ownRolePermissions");
  }
  return null;
}

/** Why the role can't be archived now, or null if it can. */
export function roleArchiveLockReason(t: Translator, actor: RoleActor, role: RoleDto): string | null {
  if (role.isSystem) return t("settings.roleRules.tizimRoliniArxivlabBolmaydi");
  if (actor.roleKeys.has(role.key)) return t("settings.roleRules.ownRoleArchive");
  if (role.activeUserCount > 0) return t("settings.roleRules.avvalRolniXodimlardanOlib");
  return null;
}
