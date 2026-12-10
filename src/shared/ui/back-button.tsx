"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "./button";
import { useTranslations } from "next-intl";

/** The browser's Navigation API: not in every browser, and not in TypeScript's DOM types yet. */
type NavigationApi = { canGoBack?: boolean };

/**
 * True when the previous history entry is a page of this site. The Navigation API only lists
 * same-origin entries, so "back" can't leave the app (a pasted link, a new tab).
 */
function canGoBackInApp(): boolean {
  const navigation = (window as Window & { navigation?: NavigationApi }).navigation;
  return navigation?.canGoBack === true;
}

type BackButtonProps = {
  /** Where to go when there is no page of ours to go back to: usually the list page. */
  fallbackHref: string;
  className?: string;
};

/**
 * "← Orqaga": goes back to the page the user came from (a list keeps its filters, page and
 * scroll), or to `fallbackHref` when the page was opened directly. It is a link to
 * `fallbackHref` underneath, so Cmd/Ctrl-click and middle-click open that page in a new tab.
 */
export function BackButton({ fallbackHref, className }: BackButtonProps) {
  const t = useTranslations();
  const router = useRouter();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    // Opening in a new tab or window: leave it to the browser.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    if (!canGoBackInApp()) return;
    event.preventDefault();
    router.back();
  };

  return (
    <Button variant="ghost" size="sm" className={cn("-ml-2 self-start", className)} asChild>
      <Link href={fallbackHref} onClick={handleClick}>
        <ArrowLeftIcon data-icon="inline-start" />
        {t("shared.backButton.orqaga")}
      </Link>
    </Button>
  );
}
