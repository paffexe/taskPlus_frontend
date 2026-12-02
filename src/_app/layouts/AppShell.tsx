"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/shared/api";
import { env } from "@/shared/config";
import { Separator } from "@/shared/ui/separator";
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
  SidebarProvider,
  SidebarTrigger,
} from "@/shared/ui/sidebar";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { HeaderAvatar } from "./HeaderAvatar";
import { navigation } from "./navigation";
import { SessionGuard } from "./SessionGuard";

/** App-wide layout for every signed-in screen: sidebar + top bar + content. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SessionGuard>
      <Shell>{children}</Shell>
    </SessionGuard>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  const visibleNavigation = navigation.filter((item) => item.isVisible?.(permissions) ?? true);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <div className="px-2 py-1.5 text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            TaskPlus
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {visibleNavigation.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={pathname === item.href || pathname.startsWith(`${item.href}/`)}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <span className="px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
            v{env.appVersion}
          </span>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <HeaderAvatar />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
