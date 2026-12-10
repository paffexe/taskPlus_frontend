import type { MessageKey, Translator } from "@/shared/i18n";

/**
 * Uzbek names for the built-in (system) roles (handoff §5). The backend seeds them with
 * English names and descriptions; an admin can rename any role in Settings. The Uzbek text is
 * shown only while a system role still has its seeded English text, so a rename shows up.
 */
/** `name` and `description` are the backend's seeded English text; `label` and `about` are keys. */
type SystemRoleText = { name: string; description: string; label: MessageKey; about: MessageKey };

const systemRoles: Record<string, SystemRoleText> = {
  super_admin: {
    // i18n-ignore
    name: "Super admin",
    // i18n-ignore
    description: "System owner / technical lead: roles, settings, share rules, backups.",
    label: "shared.roles.superAdmin.label",
    about: "shared.roles.superAdmin.about",
  },
  head: {
    // i18n-ignore
    name: "Head",
    // i18n-ignore
    description: "Director, head of department: all reports, approvals, staff activity.",
    label: "shared.roles.head.label",
    about: "shared.roles.head.about",
  },
  manager: {
    // i18n-ignore
    name: "Manager",
    // i18n-ignore
    description: "Sales / client-facing staff: clients, orders, payments, change requests.",
    label: "shared.roles.manager.label",
    about: "shared.roles.manager.about",
  },
  developer: {
    // i18n-ignore
    name: "Developer",
    // i18n-ignore
    description: "IT team member: daily tasks, assigned work, module deliveries.",
    label: "shared.roles.developer.label",
    about: "shared.roles.developer.about",
  },
};

/** Display name of a role: Uzbek for an unrenamed system role, else `name` (or the key). */
export function getRoleLabel(t: Translator, key: string, name?: string): string {
  const system = systemRoles[key];
  if (system && (name === undefined || name === system.name)) return t(system.label);
  return name ?? key;
}

/** Description of a role: Uzbek for an unchanged system role, else the one from the backend. */
export function getRoleDescription(
  t: Translator,
  key: string,
  description?: string | null,
): string | null {
  const system = systemRoles[key];
  if (system && (description === undefined || description === system.description)) {
    return t(system.about);
  }
  return description ?? null;
}
