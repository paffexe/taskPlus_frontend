import {
  BarChart3,
  Briefcase,
  ClipboardList,
  FileClock,
  GitPullRequestArrow,
  LayoutDashboard,
  ListChecks,
  Settings,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { routes, type AppRoute } from "@/shared/config";

export type NavItem = {
  title: string;
  href: AppRoute;
  icon: LucideIcon;
  /** Hide the item when this returns false (UX only; the backend enforces access). */
  isVisible?: (permissions: readonly string[]) => boolean;
};

const can = (key: string) => (permissions: readonly string[]) => hasPermission(permissions, key);
const canScope = (base: string) => (permissions: readonly string[]) =>
  hasScopedPermission(permissions, base);

/** Sidebar entries, in the order of the admin panel screens (TZ §4.1, handoff §5). */
export const navigation: NavItem[] = [
  { title: "Boshqaruv paneli", href: routes.dashboard, icon: LayoutDashboard },
  { title: "Xodimlar", href: routes.employees, icon: Users, isVisible: can("users.read") },
  { title: "Mijozlar", href: routes.clients, icon: UserRound, isVisible: can("clients.read") },
  { title: "Xizmatlar", href: routes.services, icon: Briefcase, isVisible: can("services.read") },
  {
    title: "Buyurtmalar",
    href: routes.orders,
    icon: ClipboardList,
    isVisible: canScope("orders.read"),
  },
  {
    title: "Oʻzgartirish soʻrovlari",
    href: routes.changeRequests,
    icon: GitPullRequestArrow,
    isVisible: canScope("change_requests.read"),
  },
  {
    title: "Kunlik vazifalar",
    href: routes.tasks,
    icon: ListChecks,
    isVisible: canScope("tasks.read"),
  },
  {
    title: "Tranzaksiyalar",
    href: routes.transactions,
    icon: Wallet,
    isVisible: canScope("transactions.read"),
  },
  {
    title: "Hisobotlar",
    href: routes.reports,
    icon: BarChart3,
    isVisible: (p) => hasPermission(p, "reports.company") || hasPermission(p, "reports.employees"),
  },
  { title: "Audit jurnali", href: routes.auditLog, icon: FileClock, isVisible: can("audit_logs.read") },
  { title: "Sozlamalar", href: routes.settings, icon: Settings, isVisible: can("settings.read") },
];
