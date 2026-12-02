/**
 * Uzbek names for the built-in (system) roles (handoff §5). The backend sends English names;
 * admins can add roles of their own, so for any other key the name from the backend is shown.
 */
const systemRoleLabels: Record<string, string> = {
  super_admin: "Super admin",
  head: "Rahbar",
  manager: "Menejer",
  developer: "Dasturchi",
};

/** Display name of a role: Uzbek for system roles, else `name` (or the key itself). */
export function getRoleLabel(key: string, name?: string): string {
  return systemRoleLabels[key] ?? name ?? key;
}
