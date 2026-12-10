import {
  BarChart3,
  Briefcase,
  ClipboardList,
  FileClock,
  FolderKanban,
  GitPullRequestArrow,
  LayoutDashboard,
  ListChecks,
  Settings,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { settingsSections } from "@/_pages/settings";
import type { PinnedProjectLink } from "@/features/pin-project";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { clientsRoutes, routes, transactionsRoutes, type AppRoute } from "@/shared/config";
import type { Translator } from "@/shared/i18n";

/** A page under a collapsible sidebar item. */
export type NavSubItem = {
  title: string;
  href: string;
  isVisible?: (permissions: readonly string[]) => boolean;
  /** Heading shown above the first page of a run of pages with the same `section`. */
  section?: string;
  /** A number after the title: how many things wait there. */
  count?: number;
};

export type NavItem = {
  title: string;
  href: AppRoute;
  icon: LucideIcon;
  /** Hide the item when this returns false (UX only; the backend enforces access). */
  isVisible?: (permissions: readonly string[]) => boolean;
  /** Pages under this item: it opens and closes instead of linking to `href`. */
  items?: readonly NavSubItem[];
};

const can = (key: string) => (permissions: readonly string[]) => hasPermission(permissions, key);
const canScope = (base: string) => (permissions: readonly string[]) =>
  hasScopedPermission(permissions, base);

/** May approve drafts, and see the list they are in. */
export const canApproveTransactions = (permissions: readonly string[]) =>
  hasPermission(permissions, "transactions.approve") &&
  hasScopedPermission(permissions, "transactions.read");

/** Sidebar entries, in the order of the admin panel screens (TZ §4.1, handoff §5). */
export const navigation = (t: Translator): NavItem[] => [
  { title: t("app.navigation.boshqaruvPaneli"), href: routes.dashboard, icon: LayoutDashboard },
  { title: t("app.navigation.xodimlar"), href: routes.employees, icon: Users, isVisible: can("users.read") },
  {
    title: t("app.navigation.mijozlar"),
    href: routes.clients,
    icon: UserRound,
    isVisible: can("clients.read"),
    items: [
      { title: t("app.navigation.kompaniyalar"), href: clientsRoutes.companies },
      { title: t("app.navigation.kontaktlar"), href: clientsRoutes.contacts },
    ],
  },
  {
    title: t("app.navigation.loyihalar"),
    href: routes.projects,
    icon: FolderKanban,
    isVisible: can("projects.read"),
    // The admin's pinned projects follow, added at render time (withPinnedProjects).
    items: [{ title: t("app.navigation.barchaLoyihalar"), href: routes.projects }],
  },
  { title: t("app.navigation.xizmatlar"), href: routes.services, icon: Briefcase, isVisible: can("services.read") },
  {
    title: t("app.navigation.buyurtmalar"),
    href: routes.orders,
    icon: ClipboardList,
    isVisible: canScope("orders.read"),
  },
  {
    title: t("app.navigation.ozgartirishSorovlari"),
    href: routes.changeRequests,
    icon: GitPullRequestArrow,
    isVisible: canScope("change_requests.read"),
  },
  {
    title: t("app.navigation.kunlikVazifalar"),
    href: routes.tasks,
    icon: ListChecks,
    isVisible: canScope("tasks.read"),
  },
  {
    title: t("app.navigation.tranzaksiyalar"),
    href: routes.transactions,
    icon: Wallet,
    items: [
      {
        title: t("app.navigation.barchasi"),
        href: transactionsRoutes.all,
        isVisible: canScope("transactions.read"),
      },
      {
        // With how many drafts wait, added at render time (withDraftCount).
        title: t("app.navigation.tasdiqlash"),
        href: transactionsRoutes.approval,
        isVisible: canApproveTransactions,
      },
      {
        title: t("app.navigation.tolovJadvali"),
        href: transactionsRoutes.schedule,
        isVisible: can("payment_schedule.read"),
      },
      {
        title: t("app.navigation.xodimlarBalansi"),
        href: transactionsRoutes.balances,
        isVisible: can("earnings.read.all"),
      },
      {
        // The same page shows those people only their own.
        title: t("app.navigation.meningBalansim"),
        href: transactionsRoutes.balances,
        isVisible: (p) =>
          hasPermission(p, "earnings.read.own") && !hasPermission(p, "earnings.read.all"),
      },
    ],
  },
  {
    title: t("app.navigation.hisobotlar"),
    href: routes.reports,
    icon: BarChart3,
    isVisible: (p) => hasPermission(p, "reports.company") || hasPermission(p, "reports.employees"),
  },
  { title: t("app.navigation.auditJurnali"), href: routes.auditLog, icon: FileClock, isVisible: can("audit_logs.read") },
  {
    title: t("app.navigation.sozlamalar"),
    href: routes.settings,
    icon: Settings,
    items: settingsSections(t),
  },
];

/**
 * The items `permissions` allow, each with only its allowed pages. An item with pages is
 * hidden when none of them is allowed.
 */
export function visibleNavigation(t: Translator, permissions: readonly string[]): NavItem[] {
  return navigation(t).flatMap((item) => {
    if (item.isVisible && !item.isVisible(permissions)) return [];
    if (!item.items) return [item];
    const items = item.items.filter((sub) => sub.isVisible?.(permissions) ?? true);
    return items.length > 0 ? [{ ...item, items }] : [];
  });
}

/** Shows how many drafts wait for approval next to "Tasdiqlash". */
export function withDraftCount(items: NavItem[], count: number): NavItem[] {
  if (count === 0) return items;
  return items.map((item) =>
    item.href === routes.transactions && item.items
      ? {
          ...item,
          items: item.items.map((page) =>
            page.href === transactionsRoutes.approval ? { ...page, count } : page,
          ),
        }
      : item,
  );
}

/** Puts the user's pinned projects under "Loyihalar", in a "Biriktirilgan" section. */
export function withPinnedProjects(t: Translator, 
  items: NavItem[],
  pinned: readonly PinnedProjectLink[],
): NavItem[] {
  if (pinned.length === 0) return items;
  return items.map((item) =>
    item.href === routes.projects && item.items
      ? {
          ...item,
          items: [
            ...item.items,
            ...pinned.map((project) => ({
              title: project.name,
              href: project.href,
              section: t("app.navigation.section"),
            })),
          ],
        }
      : item,
  );
}
