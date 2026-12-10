"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import { useTranslations } from "next-intl";

export type RouteTab = {
  label: string;
  /** No link yet: shown greyed out with "tez orada" (the backend module isn't there). */
  href?: string;
  active?: boolean;
};

/**
 * A record page's sections as underlined tabs, each one a route of its own (so a link can
 * open it directly). On a narrow screen they scroll sideways and keep the current one in view.
 */
export function RouteTabs({ tabs, label }: { tabs: readonly RouteTab[]; label: string }) {
  const t = useTranslations();
  const activeRef = useRef<HTMLAnchorElement>(null);
  const activeHref = tabs.find((tab) => tab.active)?.href;
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeHref]);

  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1 border-b">
        {tabs.map((tab) => {
          const base =
            "-mb-px flex h-9 items-center gap-1.5 border-b-2 px-3 text-sm font-medium whitespace-nowrap";
          if (!tab.href) {
            return (
              <li key={tab.label}>
                <span
                  aria-disabled
                  title={t("shared.routeTabs.buBolimTezOrada")}
                  className={cn(base, "cursor-default border-transparent text-muted-foreground/70")}
                >
                  {tab.label}
                  <Badge variant="outline" className="h-4 px-1.5 text-[0.65rem] font-normal">
                    {t("shared.routeTabs.tezOrada")}
                  </Badge>
                </span>
              </li>
            );
          }
          return (
            <li key={tab.label}>
              <Link
                href={tab.href}
                ref={tab.active ? activeRef : undefined}
                aria-current={tab.active ? "page" : undefined}
                className={cn(
                  base,
                  "rounded-t-md transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                  tab.active
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
