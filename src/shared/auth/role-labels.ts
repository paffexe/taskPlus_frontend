/**
 * Uzbek names for the built-in (system) roles (handoff §5). The backend seeds them with
 * English names and descriptions; an admin can rename any role in Settings. The Uzbek text is
 * shown only while a system role still has its seeded English text, so a rename shows up.
 */
type SystemRoleText = { name: string; description: string; label: string; about: string };

const systemRoles: Record<string, SystemRoleText> = {
  super_admin: {
    name: "Super admin",
    description: "System owner / technical lead: roles, settings, share rules, backups.",
    label: "Super admin",
    about: "Tizim egasi / texnik rahbar: rollar, sozlamalar, ulush qoidalari, zaxira nusxalar.",
  },
  head: {
    name: "Head",
    description: "Director, head of department: all reports, approvals, staff activity.",
    label: "Rahbar",
    about: "Direktor, boʻlim rahbari: barcha hisobotlar, tasdiqlashlar, xodimlar faoliyati.",
  },
  manager: {
    name: "Manager",
    description: "Sales / client-facing staff: clients, orders, payments, change requests.",
    label: "Menejer",
    about:
      "Savdo va mijozlar bilan ishlash: mijozlar, buyurtmalar, toʻlovlar, oʻzgartirish soʻrovlari.",
  },
  developer: {
    name: "Developer",
    description: "IT team member: daily tasks, assigned work, module deliveries.",
    label: "Dasturchi",
    about: "IT jamoa aʼzosi: kunlik vazifalar, biriktirilgan ishlar, modul topshirish.",
  },
};

/** Display name of a role: Uzbek for an unrenamed system role, else `name` (or the key). */
export function getRoleLabel(key: string, name?: string): string {
  const system = systemRoles[key];
  if (system && (name === undefined || name === system.name)) return system.label;
  return name ?? key;
}

/** Description of a role: Uzbek for an unchanged system role, else the one from the backend. */
export function getRoleDescription(key: string, description?: string | null): string | null {
  const system = systemRoles[key];
  if (system && (description === undefined || description === system.description)) {
    return system.about;
  }
  return description ?? null;
}
