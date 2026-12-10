"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SearchIcon, XIcon } from "lucide-react";
import type { ServiceArchivedFilter } from "@/entities/service";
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
import {
  hasActiveServiceFilters,
  type ServiceFilters,
} from "../model/service-filters";
import { CategorySelect } from "./CategorySelect";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 300;

type ServicesToolbarProps = {
  filters: ServiceFilters;
  onChange: (patch: Partial<ServiceFilters>) => void;
  onReset: () => void;
  /** Page buttons, at the end of the row. */
  actions?: ReactNode;
};

export function ServicesToolbar({
  filters,
  onChange,
  onReset,
  actions,
}: ServicesToolbarProps) {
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
        <InputGroup className="col-span-2 w-full sm:w-auto sm:min-w-40 sm:flex-1 sm:max-w-72">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            className="[&::-webkit-search-cancel-button]:appearance-none"
            placeholder={t("services.servicesToolbar.xizmatNomi")}
            aria-label={t("services.servicesToolbar.xizmatlarniQidirish")}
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

        <CategorySelect
          value={filters.categoryId}
          onChange={(categoryId) => onChange({ categoryId })}
          allLabel={t("services.servicesToolbar.barchaKategoriyalar")}
          className="w-full min-w-0 sm:w-48"
        />

        <Select
          value={filters.archived}
          onValueChange={(value) =>
            onChange({ archived: value as ServiceArchivedFilter })
          }
        >
          <SelectTrigger className="w-full min-w-0 sm:w-40" aria-label={t("common.arxiv")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="false">{t("services.servicesToolbar.joriyXizmatlar")}</SelectItem>
              <SelectItem value="true">{t("common.arxivdagilar")}</SelectItem>
              <SelectItem value="all">{t("common.hammasi")}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {hasActiveServiceFilters(filters) ? (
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
