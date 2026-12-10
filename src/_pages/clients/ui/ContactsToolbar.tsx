"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Building2Icon, SearchIcon, XIcon } from "lucide-react";
import { CompanyPicker } from "@/entities/client";
import { Button } from "@/shared/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { ArchivedFilter } from "../model/client-filters";
import {
  hasActiveContactFilters,
  type ContactFilters,
} from "../model/contact-filters";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 300;

type ContactsToolbarProps = {
  filters: ContactFilters;
  /** Name of the company in `?client=`, once known. */
  companyName: string | null;
  onChange: (patch: Partial<ContactFilters>) => void;
  onReset: () => void;
  /** Page buttons ("Kontakt qoʻshish"), at the end of the row. */
  actions?: ReactNode;
};

export function ContactsToolbar({
  filters,
  companyName,
  onChange,
  onReset,
  actions,
}: ContactsToolbarProps) {
  const t = useTranslations();
  // The search box updates the URL after a short pause, not on every key press.
  const [searchText, setSearchText] = useState(filters.search);
  const [urlSearch, setUrlSearch] = useState(filters.search);
  if (filters.search !== urlSearch) {
    // Changed from outside the box (back button, "clear filters") → show it in the box.
    setUrlSearch(filters.search);
    if (filters.search !== searchText.trim()) setSearchText(filters.search);
  }
  useEffect(() => {
    const search = searchText.trim();
    if (search === filters.search) return;
    const timer = setTimeout(() => onChange({ search }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters.search, onChange]);

  return (
    // Filters wrap in their own box, so the page buttons stay at the top right of the first row.
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <InputGroup className="col-span-2 w-full sm:w-auto sm:min-w-40 sm:flex-1 sm:max-w-80">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            // The clear button below replaces the browser's own one.
            className="[&::-webkit-search-cancel-button]:appearance-none"
            placeholder={t("clients.contactsToolbar.ismTelefonUsernameYoki")}
            aria-label={t("clients.contactsToolbar.kontaktlarniQidirish")}
            maxLength={100}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {searchText ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label={t("common.qidiruvniTozalash")}
                onClick={() => setSearchText("")}
              >
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>

        {filters.clientId ? (
          // One company's own contacts (its card's "Arxivdagilar" link, or picked here).
          <div className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg bg-muted pr-1 pl-2.5 text-sm font-medium">
            <Building2Icon className="size-4 text-muted-foreground" />
            <span className="max-w-56 truncate">
              {companyName ?? t("common.kompaniya")}
            </span>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t("clients.contactsToolbar.kompaniyaFiltriniOlibTashlash")}
              onClick={() => onChange({ clientId: null })}
            >
              <XIcon />
            </Button>
          </div>
        ) : (
          <CompanyPicker
            level="all"
            value={null}
            onChange={(company) => onChange({ clientId: company.id })}
            placeholder={t("clients.contactsToolbar.barchaKompaniyalar")}
            className="w-full min-w-0 sm:w-52"
          />
        )}

        <Select
          value={filters.archived}
          onValueChange={(value) =>
            onChange({ archived: value as ArchivedFilter })
          }
        >
          <SelectTrigger className="w-full min-w-0 sm:w-44" aria-label={t("common.arxiv")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="false">{t("clients.contactsToolbar.joriyKontaktlar")}</SelectItem>
              <SelectItem value="true">{t("common.arxivdagilar")}</SelectItem>
              <SelectItem value="all">{t("common.hammasi")}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {hasActiveContactFilters(filters) ? (
          <Button
            variant="ghost"
            className="justify-self-start"
            onClick={onReset}
          >
            <XIcon data-icon="inline-start" />
            {t("common.tozalash")}
          </Button>
        ) : null}
      </div>

      {actions ? (
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
