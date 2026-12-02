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

const systemRoleDescriptions: Record<string, string> = {
  super_admin: "Tizim egasi / texnik rahbar: rollar, sozlamalar, ulush qoidalari, zaxira nusxalar.",
  head: "Direktor, boʻlim rahbari: barcha hisobotlar, tasdiqlashlar, xodimlar faoliyati.",
  manager: "Savdo va mijozlar bilan ishlash: mijozlar, buyurtmalar, toʻlovlar, oʻzgartirish soʻrovlari.",
  developer: "IT jamoa aʼzosi: kunlik vazifalar, biriktirilgan ishlar, modul topshirish.",
};

/** Description of a role: Uzbek for system roles, else the one from the backend. */
export function getRoleDescription(key: string, description?: string | null): string | null {
  return systemRoleDescriptions[key] ?? description ?? null;
}
