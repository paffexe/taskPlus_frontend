"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Building2Icon, SearchIcon, XIcon } from "lucide-react";
import { CompanyPicker } from "@/entities/client";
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
import type { ProjectArchivedFilter } from "@/entities/project";
import {
  hasActiveProjectFilters,
  type ProjectFilters,
} from "../model/project-filters";
import { StatusSelect } from "./StatusSelect";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 300;

type ProjectsToolbarProps = {
  filters: ProjectFilters;
  /** Name of the client in `?client=`, once known. */
  clientName: string | null;
  /** The manager in `?manager=`, once known (one who left is marked so). */
  manager: PickedManager | null;
  onChange: (patch: Partial<ProjectFilters>) => void;
  onReset: () => void;
  /** Page buttons, at the end of the row. */
  actions?: ReactNode;
};

export function ProjectsToolbar({
  filters,
  clientName,
  manager,
  onChange,
  onReset,
  actions,
}: ProjectsToolbarProps) {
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
        <InputGroup className="col-span-2 w-full sm:w-auto sm:min-w-40 sm:max-w-72 sm:flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            className="[&::-webkit-search-cancel-button]:appearance-none"
            placeholder={t("projects.projectsToolbar.loyihaYokiMijozNomi")}
            aria-label={t("projects.projectsToolbar.loyihalarniQidirish")}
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
          // One client's own projects (its card's link, or picked here).
          <div className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg bg-muted pr-1 pl-2.5 text-sm font-medium">
            <Building2Icon className="size-4 text-muted-foreground" />
            <span className="max-w-56 truncate">{clientName ?? t("common.mijoz")}</span>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={t("projects.projectsToolbar.mijozFiltriniOlibTashlash")}
              onClick={() => onChange({ clientId: null })}
            >
              <XIcon />
            </Button>
          </div>
        ) : (
          <CompanyPicker
            level="all"
            value={null}
            onChange={(client) => onChange({ clientId: client.id })}
            placeholder={t("common.barchaMijozlar")}
            className="w-full min-w-0 sm:w-40"
          />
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

        <StatusSelect
          value={filters.statusId}
          onChange={(statusId) => onChange({ statusId })}
          allLabel={t("projects.projectsToolbar.barchaStatuslar")}
          className="w-full min-w-0 sm:w-38"
        />

        <Select
          value={filters.archived}
          onValueChange={(value) =>
            onChange({ archived: value as ProjectArchivedFilter })
          }
        >
          <SelectTrigger className="w-full min-w-0 sm:w-36" aria-label={t("common.arxiv")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="false">{t("projects.projectsToolbar.joriyLoyihalar")}</SelectItem>
              <SelectItem value="true">{t("common.arxivdagilar")}</SelectItem>
              <SelectItem value="all">{t("common.hammasi")}</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {hasActiveProjectFilters(filters) ? (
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
