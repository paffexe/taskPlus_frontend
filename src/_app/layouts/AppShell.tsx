"use client";

import { Fragment, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ChevronRightIcon, LogOutIcon } from "lucide-react";
import { toast } from "sonner";
import { transactionQueries } from "@/entities/transaction";
import { usePinnedProjectLinks } from "@/features/pin-project";
import { useSignOut } from "@/features/sign-out";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { env } from "@/shared/config";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import { Separator } from "@/shared/ui/separator";
import { Spinner } from "@/shared/ui/spinner";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/shared/ui/sidebar";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { LanguageSwitcher } from "@/features/switch-language";
import { HeaderAvatar } from "./HeaderAvatar";
import {
  canApproveTransactions,
  visibleNavigation,
  withDraftCount,
  withPinnedProjects,
  type NavItem,
} from "./navigation";
import { SessionGuard } from "./SessionGuard";
import { useTranslations } from "next-intl";

/** App-wide layout for every signed-in screen: sidebar + top bar + content. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SessionGuard>
      <Shell>{children}</Shell>
    </SessionGuard>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  const pinned = usePinnedProjectLinks(hasPermission(permissions, "projects.read"));
  const drafts = useQuery({
    ...transactionQueries.draftCount(),
    enabled: canApproveTransactions(permissions),
  });
  const items = withDraftCount(
    withPinnedProjects(t, visibleNavigation(t, permissions), pinned),
    drafts.data ?? 0,
  );

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <div className="px-2 py-1.5 text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            {t("common.taskplus")}
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {items.map((item) =>
                item.items ? (
                  <NavGroup key={item.href} item={item} pathname={pathname} />
                ) : (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      tooltip={item.title}
                      isActive={isWithin(pathname, item.href)}
                    >
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ),
              )}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SignOutMenuItem />
          </SidebarMenu>
          <span className="px-2 text-xs text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden">
            {t("app.shell.v", { appVersion: env.appVersion })}
          </span>
        </SidebarFooter>
      </Sidebar>
      {/* min-w-0: a wide board or table scrolls inside the page instead of widening it. */}
      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="ml-auto flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <HeaderAvatar />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}

/** Signs out of this device straight from the sidebar, without opening the account page. */
function SignOutMenuItem() {
  const t = useTranslations();
  const signOut = useSignOut();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={t("common.chiqish")}
        disabled={signOut.isPending}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive active:bg-destructive/10 active:text-destructive"
        onClick={() =>
          signOut.mutate("this-device", {
            onError: () => toast.error(t("app.signOutMenuItem.chiqibBolmadiQaytaUrinib")),
          })
        }
      >
        {signOut.isPending ? <Spinner /> : <LogOutIcon />}
        <span>{t("common.chiqish")}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

/** `pathname` is `href` or a page under it. */
function isWithin(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * An item with pages under it ("Sozlamalar"): opens and closes in the sidebar, and opens by
 * itself when one of its pages is the current one. In the icon-only sidebar the pages can't
 * show, so the icon links to the first one.
 */
function NavGroup({ item, pathname }: { item: NavItem; pathname: string }) {
  const { state, isMobile } = useSidebar();
  const pages = item.items ?? [];
  const active = isWithin(pathname, item.href);
  // Pages can nest ("/clients" holds "/clients/contacts"): the longest match is the current one.
  const current = pages
    .filter((page) => isWithin(pathname, page.href))
    .reduce<string | null>(
      (best, page) => (best && best.length >= page.href.length ? best : page.href),
      null,
    );
  const [open, setOpen] = useState(active);
  // Coming into the group from elsewhere (a link, the back button) → show its pages.
  const [wasActive, setWasActive] = useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    if (active) setOpen(true);
  }

  if (state === "collapsed" && !isMobile) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton asChild tooltip={item.title} isActive={active}>
          <Link href={pages[0]?.href ?? item.href}>
            <item.icon />
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible asChild open={open} onOpenChange={setOpen} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          {/* Closed over the current page: mark the group so the user still sees where they are. */}
          <SidebarMenuButton tooltip={item.title} isActive={active && !open}>
            <item.icon />
            <span>{item.title}</span>
            <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 motion-reduce:transition-none" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {pages.map((page, index) => (
              <Fragment key={page.href}>
                {page.section && page.section !== pages[index - 1]?.section ? (
                  <li className="px-2 pt-2 pb-0.5 text-xs font-medium text-sidebar-foreground/60">
                    {page.section}
                  </li>
                ) : null}
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton asChild isActive={page.href === current}>
                    <Link href={page.href}>
                      <span>{page.title}</span>
                      {page.count ? (
                        <span className="ml-auto rounded-full bg-warning/15 px-1.5 text-xs font-medium text-warning tabular-nums">
                          {page.count}
                        </span>
                      ) : null}
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </Fragment>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}
