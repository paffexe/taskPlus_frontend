"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarRangeIcon, ClockAlertIcon, ListFilterIcon, SearchIcon, XIcon } from "lucide-react";
import { CompanyPicker, clientRefQuery } from "@/entities/client";
import { ManagerPicker, type PickedManager } from "@/entities/manager";
import { ProjectPicker, projectQueries } from "@/entities/project";
import {
  OWED_SCHEDULE_STATUSES,
  SCHEDULE_STATUSES,
  ScheduleStatusBadge,
  scheduleStatusLabels,
  type ScheduleArchivedFilter,
  type ScheduleStatus,
} from "@/entities/scheduled-payment";
import { hasPermission } from "@/shared/auth";
import { cn } from "@/shared/lib/cn";
import { todayDateOnly } from "@/shared/lib/format-date";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DatePicker } from "@/shared/ui/date-picker";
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
  hasActiveScheduleFilters,
  sameStatuses,
  weekOf,
  type ScheduleFilters,
} from "../model/schedule-filters";
import { useTranslations } from "next-intl";

const SEARCH_DELAY_MS = 300;
const OVERDUE: readonly ScheduleStatus[] = ["OVERDUE"];

export function ScheduleToolbar({
  filters,
  manager,
  permissions,
  onChange,
  onReset,
}: {
  filters: ScheduleFilters;
  /** The manager in `?manager=`, once known. */
  manager: PickedManager | null;
  permissions: readonly string[];
  onChange: (patch: Partial<ScheduleFilters>) => void;
  onReset: () => void;
}) {
  const t = useTranslations();
  // Others see only their own orders: there is no one to filter by.
  const seesAll = hasPermission(permissions, "orders.read.all");

  // The search box updates the URL after a short pause, not on every key press.
  const [searchText, setSearchText] = useState(filters.search);
  const [urlSearch, setUrlSearch] = useState(filters.search);
  if (filters.search !== urlSearch) {
    setUrlSearch(filters.search);
    if (filters.search !== searchText.trim()) setSearchText(filters.search);
  }
  useEffect(() => {
    const search = searchText.trim();
    if (search === filters.search) return;
    const timer = setTimeout(() => onChange({ search }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters.search, onChange]);

  const overdueOnly = sameStatuses(filters.statuses, OVERDUE);
  const week = weekOf(todayDateOnly());
  const thisWeek = filters.dueFrom === week.from && filters.dueTo === week.to;

  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
      <InputGroup className="col-span-2 w-full sm:w-auto sm:min-w-40 sm:max-w-64 sm:flex-1">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          className="[&::-webkit-search-cancel-button]:appearance-none"
          placeholder={t("scheduledPayments.scheduleToolbar.buyurtmaLoyihaMijozYoki")}
          aria-label={t("scheduledPayments.scheduleToolbar.rejadagiTolovlarniQidirish")}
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
        <ManagerPicker
          value={
            filters.managerId ? (manager ?? { id: filters.managerId, fullName: t("common.menejer") }) : null
          }
          onChange={(picked) => onChange({ managerId: picked?.id ?? null })}
          noneLabel={t("common.barchaMenejerlar")}
          className="w-full min-w-0 sm:w-42"
        />
      ) : null}

      <Button
        variant="outline"
        aria-pressed={overdueOnly}
        className={cn(
          overdueOnly &&
            "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive",
        )}
        onClick={() => onChange({ statuses: overdueOnly ? OWED_SCHEDULE_STATUSES : OVERDUE })}
      >
        <ClockAlertIcon data-icon="inline-start" />
        {t("scheduledPayments.scheduleToolbar.muddatiOtganlar")}
      </Button>

      <Button
        variant="outline"
        aria-pressed={thisWeek}
        className={cn(thisWeek && "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary")}
        onClick={() =>
          onChange(thisWeek ? { dueFrom: "", dueTo: "" } : { dueFrom: week.from, dueTo: week.to })
        }
      >
        <CalendarRangeIcon data-icon="inline-start" />
        {t("scheduledPayments.scheduleToolbar.shuHafta")}
      </Button>

      <MoreFilters filters={filters} permissions={permissions} onChange={onChange} />

      {hasActiveScheduleFilters(filters) ? (
        <Button variant="ghost" className="justify-self-start" onClick={onReset}>
          <XIcon data-icon="inline-start" />
          {t("common.tozalash")}
        </Button>
      ) : null}
    </div>
  );
}

/** "Holat: Toʻlanmaganlar" — a checklist of statuses, with quick "owed" / "all" choices. */
function StatusFilter({
  value,
  onChange,
}: {
  value: readonly ScheduleStatus[];
  onChange: (value: readonly ScheduleStatus[]) => void;
}) {
  const t = useTranslations();
  const all = value.length === 0;
  const label = all
    ? t("common.hammasi")
    : sameStatuses(value, OWED_SCHEDULE_STATUSES)
      ? t("scheduledPayments.statusFilter.tolanmaganlar")
      : value.length === 1
        ? scheduleStatusLabels(t)[value[0]]
        : t("common.countItems", { valueCount: value.length });
  const toggle = (status: ScheduleStatus, checked: boolean) => {
    const current = all ? SCHEDULE_STATUSES : value;
    const next = checked ? [...current, status] : current.filter((s) => s !== status);
    onChange(
      next.length === SCHEDULE_STATUSES.length
        ? []
        : next.length === 0
          ? OWED_SCHEDULE_STATUSES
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
          {SCHEDULE_STATUSES.map((status) => (
            <label
              key={status}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted"
            >
              <Checkbox
                checked={all || value.includes(status)}
                onCheckedChange={(next) => toggle(status, next === true)}
              />
              <ScheduleStatusBadge status={status} />
            </label>
          ))}
        </div>
        <div className="mt-1 flex gap-1 border-t pt-1.5">
          <Button
            size="sm"
            variant="ghost"
            className="flex-1"
            onClick={() => onChange(OWED_SCHEDULE_STATUSES)}
          >
            {t("scheduledPayments.statusFilter.tolanmaganlar")}
          </Button>
          <Button size="sm" variant="ghost" className="flex-1" onClick={() => onChange([])}>
            {t("common.hammasi")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** "Filtrlar": client, project, a due date range, archive; with a count of the ones set. */
function MoreFilters({
  filters,
  permissions,
  onChange,
}: {
  filters: ScheduleFilters;
  permissions: readonly string[];
  onChange: (patch: Partial<ScheduleFilters>) => void;
}) {
  const t = useTranslations();
  const count = countMoreFilters(filters);
  const seesClients = hasPermission(permissions, "clients.read");
  const seesProjects = hasPermission(permissions, "projects.read");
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
  const datesSet = !!(filters.dueFrom || filters.dueTo);
  const reversed = !!filters.dueFrom && !!filters.dueTo && filters.dueTo < filters.dueFrom;
  const year = new Date().getFullYear();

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
        <FilterRow
          label={t("scheduledPayments.moreFilters.muddatOraligi")}
          onClear={datesSet ? () => onChange({ dueFrom: "", dueTo: "" }) : undefined}
        >
          <div className="grid grid-cols-2 gap-2">
            <DatePicker
              aria-label={t("scheduledPayments.moreFilters.dan")}
              value={filters.dueFrom}
              onChange={(dueFrom) => onChange({ dueFrom })}
              placeholder={t("scheduledPayments.moreFilters.dan")}
              fromYear={2015}
              toYear={year + 5}
            />
            <DatePicker
              aria-label={t("scheduledPayments.moreFilters.gacha")}
              value={filters.dueTo}
              onChange={(dueTo) => onChange({ dueTo })}
              placeholder={t("scheduledPayments.moreFilters.gacha")}
              fromYear={2015}
              toYear={year + 5}
              aria-invalid={reversed || undefined}
            />
          </div>
          {reversed ? (
            <span className="mt-1 block text-xs text-destructive">
              {t("scheduledPayments.moreFilters.gachaSanasiDanDan")}
            </span>
          ) : datesSet ? (
            <span className="mt-1 block text-xs text-muted-foreground">
              {t("scheduledPayments.moreFilters.sanasiYoqQabulniKutayotgan")}
            </span>
          ) : null}
        </FilterRow>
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
            onValueChange={(value) => onChange({ archived: value as ScheduleArchivedFilter })}
          >
            <SelectTrigger className="w-full" aria-label={t("common.arxiv")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="false">{t("scheduledPayments.moreFilters.joriylari")}</SelectItem>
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
            onClick={() =>
              onChange({ clientId: null, projectId: null, archived: "false", dueFrom: "", dueTo: "" })
            }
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
