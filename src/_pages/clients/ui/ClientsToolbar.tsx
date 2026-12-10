"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CornerDownRightIcon, SearchIcon, XIcon } from "lucide-react";
import { ManagerPicker, type PickedManager } from "@/entities/manager";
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
  hasActiveFilters,
  type ArchivedFilter,
  type ClientFilters,
  type ClientLevel,
} from "../model/client-filters";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 300;

type ClientsToolbarProps = {
  filters: ClientFilters;
  /** Name of the company whose branches are listed (`?parent=`), once known. */
  parentName: string | null;
  /** The manager in `?manager=`, once known (one who left is marked so). */
  manager: PickedManager | null;
  onChange: (patch: Partial<ClientFilters>) => void;
  onReset: () => void;
  /** Page buttons ("Yangi mijoz"), at the end of the row. */
  actions?: ReactNode;
};

export function ClientsToolbar({
  filters,
  parentName,
  manager,
  onChange,
  onReset,
  actions,
}: ClientsToolbarProps) {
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
            placeholder={t("clients.clientsToolbar.nomiKontaktTelefonYoki")}
            aria-label={t("clients.clientsToolbar.mijozlarniQidirish")}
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

        {filters.parentId ? (
          // Listing one company's branches (its "3 ta filial" link): the type filter is implied.
          <div className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg bg-muted pr-1 pl-2.5 text-sm font-medium">
            <CornerDownRightIcon className="size-4 text-muted-foreground" />
            <span className="max-w-56 truncate">
              {parentName ? t("clients.clientsToolbar.filiallari", { parentName }) : t("clients.clientsToolbar.kompaniyaFiliallari")}
            </span>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t("clients.clientsToolbar.filtrniOlibTashlash")}
              onClick={() => onChange({ parentId: null })}
            >
              <XIcon />
            </Button>
          </div>
        ) : (
          <Select
            value={filters.level}
            onValueChange={(value) => onChange({ level: value as ClientLevel })}
          >
            <SelectTrigger className="w-full min-w-0 sm:w-42" aria-label={t("clients.clientsToolbar.turi")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">{t("common.barchaMijozlar")}</SelectItem>
                <SelectItem value="head">{t("clients.clientsToolbar.boshKompaniyalar")}</SelectItem>
                <SelectItem value="branch">{t("common.filiallar")}</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        )}

        <ManagerPicker
          value={
            filters.managerId
              ? (manager ?? { id: filters.managerId, fullName: t("common.menejer") })
              : null
          }
          onChange={(manager) => onChange({ managerId: manager?.id ?? null })}
          noneLabel={t("common.barchaMenejerlar")}
          className="w-full min-w-0 sm:w-42"
        />

        <Select
          value={filters.archived}
          onValueChange={(value) =>
            onChange({ archived: value as ArchivedFilter })
          }
        >
          <SelectTrigger className="w-full min-w-0 sm:w-36" aria-label={t("common.arxiv")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="false">{t("clients.clientsToolbar.joriyMijozlar")}</SelectItem>
              <SelectItem value="true">{t("common.arxivdagilar")}</SelectItem>
              <SelectItem value="all">{t("common.hammasi")}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {hasActiveFilters(filters) ? (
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
