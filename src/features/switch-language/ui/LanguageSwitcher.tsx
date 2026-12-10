"use client";

import { Check, Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { localeNames, routing, type Locale } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { setLocaleCookie } from "../model/set-locale-cookie";

/**
 * Language menu. The choice is kept in a cookie and the page reloads in that language;
 * the address stays the same.
 */
export function LanguageSwitcher() {
  const t = useTranslations();
  const current = useLocale();

  const choose = (locale: Locale) => {
    if (locale === current) return;
    setLocaleCookie(locale);
    window.location.reload();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={t("switchLanguage.languageSwitcher.label")}>
          <Languages />
          {localeNames[current as Locale]}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          {routing.locales.map((locale) => (
            <DropdownMenuItem key={locale} lang={locale} onClick={() => choose(locale)}>
              {localeNames[locale]}
              {locale === current ? <Check className="ml-auto" /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
