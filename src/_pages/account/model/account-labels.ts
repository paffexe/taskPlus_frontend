/**
 * Display names for the default roles (handoff §5). Roles are rows in a table and admins
 * can add new ones, so unknown keys are shown as they are.
 */
const roleLabels: Record<string, string> = {
  super_admin: "Super admin",
  head: "Rahbar",
  manager: "Menejer",
  developer: "Dasturchi",
};

export function getRoleLabel(role: string): string {
  return roleLabels[role] ?? role;
}
