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
import { hasActiveServiceFilters, type ServiceFilters } from "../model/service-filters";
import { CategorySelect } from "./CategorySelect";

const SEARCH_DELAY_MS = 300;

type ServicesToolbarProps = {
  filters: ServiceFilters;
  onChange: (patch: Partial<ServiceFilters>) => void;
  onReset: () => void;
  /** Page buttons, at the end of the row. */
  actions?: ReactNode;
};

export function ServicesToolbar({ filters, onChange, onReset, actions }: ServicesToolbarProps) {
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
      <InputGroup className="w-full sm:w-72">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          className="[&::-webkit-search-cancel-button]:appearance-none"
          placeholder="Xizmat nomi"
          aria-label="Xizmatlarni qidirish"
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

      <CategorySelect
        value={filters.categoryId}
        onChange={(categoryId) => onChange({ categoryId })}
        allLabel="Barcha kategoriyalar"
        className="w-48"
      />

      <Select
        value={filters.archived}
        onValueChange={(value) => onChange({ archived: value as ServiceArchivedFilter })}
      >
        <SelectTrigger className="w-40" aria-label="Arxiv">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="false">Joriy xizmatlar</SelectItem>
            <SelectItem value="true">Arxivdagilar</SelectItem>
            <SelectItem value="all">Hammasi</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      {hasActiveServiceFilters(filters) ? (
        <Button variant="ghost" onClick={onReset}>
          <XIcon data-icon="inline-start" />
          Tozalash
        </Button>
      ) : null}

      {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
