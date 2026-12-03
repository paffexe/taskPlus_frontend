"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CornerDownRightIcon, SearchIcon, XIcon } from "lucide-react";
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
  type ClientSort,
} from "../model/client-filters";

const SEARCH_DELAY_MS = 300;

type ClientsToolbarProps = {
  filters: ClientFilters;
  /** Name of the company whose branches are listed (`?parent=`), once known. */
  parentName: string | null;
  onChange: (patch: Partial<ClientFilters>) => void;
  onReset: () => void;
  /** Page buttons ("Yangi mijoz"), at the end of the row. */
  actions?: ReactNode;
};

export function ClientsToolbar({
  filters,
  parentName,
  onChange,
  onReset,
  actions,
}: ClientsToolbarProps) {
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
    <div className="flex flex-wrap items-center gap-2">
      <InputGroup className="w-full sm:w-80">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          // The clear button below replaces the browser's own one.
          className="[&::-webkit-search-cancel-button]:appearance-none"
          placeholder="Nomi, kontakt, telefon yoki @username"
          aria-label="Mijozlarni qidirish"
          maxLength={100}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        {searchText ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label="Qidiruvni tozalash"
              onClick={() => setSearchText("")}
            >
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>

      {filters.parentId ? (
        // Listing one company's branches (its "3 ta filial" link): the type filter is implied.
        <div className="flex h-8 items-center gap-1.5 rounded-lg bg-muted pr-1 pl-2.5 text-sm font-medium">
          <CornerDownRightIcon className="size-4 text-muted-foreground" />
          <span className="max-w-56 truncate">
            {parentName ? `${parentName} filiallari` : "Kompaniya filiallari"}
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Filtrni olib tashlash"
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
          <SelectTrigger className="w-44" aria-label="Turi">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">Barcha mijozlar</SelectItem>
              <SelectItem value="head">Bosh kompaniyalar</SelectItem>
              <SelectItem value="branch">Filiallar</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      )}

      <Select
        value={filters.archived}
        onValueChange={(value) => onChange({ archived: value as ArchivedFilter })}
      >
        <SelectTrigger className="w-40" aria-label="Arxiv">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="false">Joriy mijozlar</SelectItem>
            <SelectItem value="true">Arxivdagilar</SelectItem>
            <SelectItem value="all">Hammasi</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        value={filters.sort}
        onValueChange={(value) => onChange({ sort: value as ClientSort })}
      >
        <SelectTrigger className="w-48" aria-label="Tartib">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="createdAt">Yangilari avval</SelectItem>
            <SelectItem value="name">Nomi boʻyicha (A–Z)</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      {hasActiveFilters(filters) ? (
        <Button variant="ghost" onClick={onReset}>
          <XIcon data-icon="inline-start" />
          Tozalash
        </Button>
      ) : null}

      {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
