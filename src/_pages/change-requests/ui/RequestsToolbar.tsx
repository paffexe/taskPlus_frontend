"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClockAlertIcon, ListFilterIcon, SearchIcon, XIcon } from "lucide-react";
import {
  OPEN_REQUEST_STATUSES,
  REQUEST_STATUSES,
  RequestStatusBadge,
  requestStatusLabels,
  type RequestArchivedFilter,
  type RequestStatus,
} from "@/entities/change-request";
import { CompanyPicker, clientRefQuery } from "@/entities/client";
import { EmployeePicker, employeeQueries } from "@/entities/employee";
import { ManagerPicker, type PickedManager } from "@/entities/manager";
import { ProjectPicker, projectQueries } from "@/entities/project";
import { hasPermission } from "@/shared/auth";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  countMoreFilters,
  hasActiveRequestFilters,
  sameStatuses,
  type RequestFilters,
} from "../model/request-filters";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 300;

type RequestsToolbarProps = {
  filters: RequestFilters;
  /** The manager in `?manager=`, once known (one who left is marked so). */
  manager: PickedManager | null;
  permissions: readonly string[];
  onChange: (patch: Partial<RequestFilters>) => void;
  onReset: () => void;
  /** Page buttons, at the end of the row. */
  actions?: ReactNode;
};

export function RequestsToolbar({
  filters,
  manager,
  permissions,
  onChange,
  onReset,
  actions,
}: RequestsToolbarProps) {
  const t = useTranslations();
  // Others see only their own requests: there is no one to filter by.
  const seesAll = hasPermission(permissions, "change_requests.read.all");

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

  const employees = useQuery({
    ...employeeQueries.options(),
    enabled: seesAll && !!filters.assigneeId,
  });
  const assignee = filters.assigneeId
    ? (employees.data?.find((option) => option.id === filters.assigneeId) ?? {
        id: filters.assigneeId,
        fullName: t("common.xodim"),
      })
    : null;

  return (
    // Filters wrap in their own box, so the page buttons stay at the top right of the first row.
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <InputGroup className="col-span-2 w-full sm:w-auto sm:min-w-40 sm:max-w-64 sm:flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            className="[&::-webkit-search-cancel-button]:appearance-none"
            placeholder={t("changeRequests.requestsToolbar.sorovLoyihaYokiMijoz")}
            aria-label={t("changeRequests.requestsToolbar.sorovlarniQidirish")}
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

        <StatusFilter value={filters.statuses} onChange={(statuses) => onChange({ statuses })} />

        {seesAll ? (
          <>
            <EmployeePicker
              value={assignee}
              onChange={(picked) => onChange({ assigneeId: picked?.id ?? null })}
              noneLabel={t("changeRequests.requestsToolbar.barchaIjrochilar")}
              className="w-full min-w-0 sm:w-42"
            />
            <ManagerPicker
              value={
                filters.managerId
                  ? (manager ?? { id: filters.managerId, fullName: t("common.menejer") })
                  : null
              }
              onChange={(picked) => onChange({ managerId: picked?.id ?? null })}
              noneLabel={t("common.barchaMenejerlar")}
              className="w-full min-w-0 sm:w-42"
            />
          </>
        ) : null}

        <Button
          variant="outline"
          aria-pressed={filters.overdue}
          className={cn(
            filters.overdue &&
              "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive",
          )}
          onClick={() => onChange({ overdue: !filters.overdue })}
        >
          <ClockAlertIcon data-icon="inline-start" />
          {t("changeRequests.requestsToolbar.kechikkanlar")}
        </Button>

        <MoreFilters filters={filters} permissions={permissions} onChange={onChange} />

        {hasActiveRequestFilters(filters) ? (
          <Button variant="ghost" className="justify-self-start" onClick={onReset}>
            <XIcon data-icon="inline-start" />
            {t("common.tozalash")}
          </Button>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">{actions}</div>
    </div>
  );
}

/** "Holat: Ochiqlari" — a checklist of statuses, with quick "open" / "all" choices. */
function StatusFilter({
  value,
  onChange,
}: {
  value: readonly RequestStatus[];
  onChange: (value: readonly RequestStatus[]) => void;
}) {
  const t = useTranslations();
  const all = value.length === 0;
  const label = all
    ? t("common.hammasi")
    : sameStatuses(value, OPEN_REQUEST_STATUSES)
      ? t("common.ochiqlari")
      : value.length === 1
        ? requestStatusLabels(t)[value[0]]
        : t("common.countItems", { valueCount: value.length });
  const toggle = (status: RequestStatus, checked: boolean) => {
    const current = all ? REQUEST_STATUSES : value;
    const next = checked ? [...current, status] : current.filter((s) => s !== status);
    // Every status ticked = no status filter.
    onChange(
      next.length === REQUEST_STATUSES.length
        ? []
        : next.length === 0
          ? OPEN_REQUEST_STATUSES
          : next,
    );
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full min-w-0 justify-start font-normal sm:w-auto">
          <span className="text-muted-foreground">{t("common.holat2")}</span>
          <span className="truncate font-medium">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-1.5">
        <div role="group" aria-label={t("common.holatlar")}>
          {REQUEST_STATUSES.map((status) => (
            <label
              key={status}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted"
            >
              <Checkbox
                checked={all || value.includes(status)}
                onCheckedChange={(next) => toggle(status, next === true)}
              />
              <RequestStatusBadge status={status} />
            </label>
          ))}
        </div>
        <div className="mt-1 flex gap-1 border-t pt-1.5">
          <Button
            size="sm"
            variant="ghost"
            className="flex-1"
            onClick={() => onChange(OPEN_REQUEST_STATUSES)}
          >
            {t("common.ochiqlari")}
          </Button>
          <Button size="sm" variant="ghost" className="flex-1" onClick={() => onChange([])}>
            {t("common.hammasi")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** "Filtrlar": the rarer filters, with a count of the ones set. */
function MoreFilters({
  filters,
  permissions,
  onChange,
}: {
  filters: RequestFilters;
  permissions: readonly string[];
  onChange: (patch: Partial<RequestFilters>) => void;
}) {
  const t = useTranslations();
  const count = countMoreFilters(filters);
  // The lists to pick from need their own permissions.
  const seesClients = hasPermission(permissions, "clients.read");
  const seesProjects = hasPermission(permissions, "projects.read");
  // Names of what the URL picked: the pickers only know ids from it.
  const client = useQuery({
    ...clientRefQuery(filters.clientId ?? 0),
    enabled: seesClients && !!filters.clientId,
    retry: false,
  });
  const project = useQuery({
    ...projectQueries.detail(filters.projectId ?? 0),
    enabled: seesProjects && !!filters.projectId,
    retry: false,
  });

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full sm:w-auto">
          <ListFilterIcon data-icon="inline-start" />
          {t("common.filtrlar")}{count > 0 ? (
            <Badge className="h-4.5 min-w-4.5 rounded-full px-1 tabular-nums">{count}</Badge>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-80 flex-col gap-3 p-3">
        {seesClients ? (
          <FilterRow
            label={t("common.mijoz")}
            onClear={filters.clientId ? () => onChange({ clientId: null }) : undefined}
          >
            <CompanyPicker
              level="all"
              value={
                filters.clientId
                  ? { id: filters.clientId, name: client.data?.name ?? t("common.mijoz") }
                  : null
              }
              onChange={(picked) => onChange({ clientId: picked.id })}
              placeholder={t("common.barchaMijozlar")}
            />
          </FilterRow>
        ) : null}
        {seesProjects ? (
          <FilterRow
            label={t("common.loyiha")}
            onClear={filters.projectId ? () => onChange({ projectId: null }) : undefined}
          >
            <ProjectPicker
              value={
                filters.projectId
                  ? project.data
                    ? { id: project.data.id, name: project.data.name, client: project.data.client }
                    : { id: filters.projectId, name: t("common.loyiha"), client: { id: 0, name: "" } }
                  : null
              }
              clientId={filters.clientId ?? undefined}
              onChange={(picked) => onChange({ projectId: picked.id })}
              placeholder={t("common.barchaLoyihalar")}
            />
          </FilterRow>
        ) : null}
        <FilterRow label={t("common.arxiv")}>
          <Select
            value={filters.archived}
            onValueChange={(value) => onChange({ archived: value as RequestArchivedFilter })}
          >
            <SelectTrigger className="w-full" aria-label={t("common.arxiv")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="false">{t("changeRequests.moreFilters.joriySorovlar")}</SelectItem>
                <SelectItem value="true">{t("common.arxivdagilar")}</SelectItem>
                <SelectItem value="all">{t("common.hammasi")}</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </FilterRow>
        {count > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ clientId: null, projectId: null, archived: "false" })}
          >
            <XIcon data-icon="inline-start" />
            {t("common.buFiltrlarniTozalash")}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function FilterRow({
  label,
  onClear,
  children,
}: {
  label: string;
  /** Shown when the filter is set and its picker has no "all" choice. */
  onClear?: () => void;
  children: ReactNode;
}) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">{children}</div>
        {onClear ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("common.removeFilter", { label })}
            onClick={onClear}
          >
            <XIcon />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
