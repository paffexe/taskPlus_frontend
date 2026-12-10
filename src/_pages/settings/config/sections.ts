import { hasPermission } from "@/shared/auth";
import { settingsRoutes } from "@/shared/config";
import type { Translator } from "@/shared/i18n";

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
export const settingsSections = (t: Translator): readonly SettingsSection[] => [
  {
    title: t("settings.sections.rollarVaRuxsatlar"),
    href: settingsRoutes.roles,
    isVisible: (permissions) => hasPermission(permissions, "roles.read"),
  },
  {
    title: t("settings.sections.saytgaKirish"),
    href: settingsRoutes.logins,
    isVisible: canManageLogins,
  },
  {
    title: t("settings.sections.loyihaStatuslari"),
    href: settingsRoutes.projectStatuses,
    isVisible: (permissions) => hasPermission(permissions, "projects.manage_statuses"),
  },
  {
    title: t("settings.sections.xizmatKategoriyalari"),
    href: settingsRoutes.serviceCategories,
    isVisible: (permissions) => hasPermission(permissions, "services.manage_categories"),
  },
  {
    title: t("settings.sections.buyurtmaQismlari"),
    href: settingsRoutes.orderParts,
    isVisible: (permissions) => hasPermission(permissions, "orders.manage_parts"),
  },
  {
    title: t("settings.sections.menejerUlushlari"),
    href: settingsRoutes.shares,
    isVisible: (permissions) => hasPermission(permissions, "shares.read"),
  },
];

/** The first settings page `permissions` allow, or null when there is none. */
export function firstSettingsSection(t: Translator, permissions: readonly string[]): SettingsSection | null {
  return settingsSections(t).find((section) => section.isVisible(permissions)) ?? null;
}
