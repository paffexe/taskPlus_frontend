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
import { routes, type AppRoute } from "@/shared/config";

export type NavItem = { title: string; href: AppRoute; icon: LucideIcon };

/** Sidebar entries, in the order of the admin panel screens (TZ §4.1). */
export const navigation: NavItem[] = [
  { title: "Boshqaruv paneli", href: routes.dashboard, icon: LayoutDashboard },
  { title: "Xodimlar", href: routes.employees, icon: Users },
  { title: "Mijozlar", href: routes.clients, icon: UserRound },
  { title: "Xizmatlar", href: routes.services, icon: Briefcase },
  { title: "Buyurtmalar", href: routes.orders, icon: ClipboardList },
  { title: "Oʻzgartirish soʻrovlari", href: routes.changeRequests, icon: GitPullRequestArrow },
  { title: "Kunlik vazifalar", href: routes.tasks, icon: ListChecks },
  { title: "Tranzaksiyalar", href: routes.transactions, icon: Wallet },
  { title: "Hisobotlar", href: routes.reports, icon: BarChart3 },
  { title: "Audit jurnali", href: routes.auditLog, icon: FileClock },
  { title: "Sozlamalar", href: routes.settings, icon: Settings },
];
