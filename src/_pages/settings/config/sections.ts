import { hasPermission } from "@/shared/auth";
import { settingsRoutes } from "@/shared/config";

export type SettingsSection = {
  title: string;
  href: string;
  /** Hide the page when this returns false (UX only; the backend enforces access). */
  isVisible: (permissions: readonly string[]) => boolean;
};

/** Saytga kirish: setting logins, and the employee list it comes from (GET /users). */
export function canManageLogins(permissions: readonly string[]): boolean {
  return (
    hasPermission(permissions, "users.manage_credentials") &&
    hasPermission(permissions, "users.read")
  );
}

/**
 * Settings pages, in sidebar order (sub-items of "Sozlamalar"). /settings opens the first
 * one the user may see.
 */
export const settingsSections: readonly SettingsSection[] = [
  {
    title: "Rollar va ruxsatlar",
    href: settingsRoutes.roles,
    isVisible: (permissions) => hasPermission(permissions, "roles.read"),
  },
  {
    title: "Saytga kirish",
    href: settingsRoutes.logins,
    isVisible: canManageLogins,
  },
  {
    title: "Loyiha statuslari",
    href: settingsRoutes.projectStatuses,
    isVisible: (permissions) => hasPermission(permissions, "projects.manage_statuses"),
  },
  {
    title: "Xizmat kategoriyalari",
    href: settingsRoutes.serviceCategories,
    isVisible: (permissions) => hasPermission(permissions, "services.manage_categories"),
  },
  {
    title: "Buyurtma qismlari",
    href: settingsRoutes.orderParts,
    isVisible: (permissions) => hasPermission(permissions, "orders.manage_parts"),
  },
  {
    title: "Menejer ulushlari",
    href: settingsRoutes.shares,
    isVisible: (permissions) => hasPermission(permissions, "shares.read"),
  },
];

/** The first settings page `permissions` allow, or null when there is none. */
export function firstSettingsSection(permissions: readonly string[]): SettingsSection | null {
  return settingsSections.find((section) => section.isVisible(permissions)) ?? null;
}
