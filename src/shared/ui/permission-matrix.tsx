"use client";

import { useMemo, useState } from "react";
import { ChevronRightIcon, LockIcon } from "lucide-react";
import type { PermissionGroupDto } from "@/shared/api";
import {
  PERMISSION_LEVELS,
  comparePermissionGroups,
  comparePermissionKeys,
  getPermissionGroupLabel,
  getPermissionLabel,
  getPermissionLevel,
  getPermissionShortLabel,
  getPermissionLevelLabel,
  type PermissionLevel,
} from "@/shared/auth";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import { Skeleton } from "@/shared/ui/skeleton";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/**
 * One permission's checkbox: ticked, changeable, and why not. `locked` draws a lock (the
 * caller explains it once in `lockedHint`); `note` is a few words shown after the label.
 */
export type PermissionState = {
  checked: boolean;
  disabled?: boolean;
  locked?: boolean;
  note?: string | null;
};

type PermissionMatrixProps = {
  /** GET /permissions. */
  catalogue: readonly PermissionGroupDto[];
  /** Keeps checkbox ids unique when two matrices are on one page. */
  idPrefix: string;
  getState: (key: string) => PermissionState;
  /** One key, or every changeable key of a level from a level checkbox. */
  onChange: (keys: string[], on: boolean) => void;
  disabled?: boolean;
  /** Level checkboxes on each section and in the header, to set many at once. */
  bulk?: boolean;
  /** What the lock icon means, shown once above the table when any permission is locked. */
  lockedHint?: string;
};

/** Level → colour of its marker: a ramp from looking, to changing, to removing. */
const levelDots: Record<PermissionLevel, string> = {
  read: "bg-info",
  write: "bg-warning",
  delete: "bg-destructive",
};

type Item = PermissionState & { key: string; label: string; fullLabel: string };
type Section = {
  resource: string;
  label: string;
  levels: Record<PermissionLevel, Item[]>;
  all: Item[];
};

/**
 * Permissions as a table: one row per section of the panel, one column per level
 * (Koʻrish / Oʻzgartirish / Oʻchirish). Rows open to show the single permissions.
 */
export function PermissionMatrix({
  catalogue,
  idPrefix,
  getState,
  onChange,
  disabled = false,
  bulk = false,
  lockedHint,
}: PermissionMatrixProps) {
  const t = useTranslations();
  const sections = useMemo(() => toSections(t, catalogue), [t, catalogue]);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());

  // States depend on the caller's selection, so they are read on every render.
  const withState = sections.map((section) => {
    const levels = {} as Record<PermissionLevel, Item[]>;
    for (const level of PERMISSION_LEVELS) {
      levels[level] = section.levels[level].map((item) => ({ ...item, ...getState(item.key) }));
    }
    return { ...section, levels, all: PERMISSION_LEVELS.flatMap((level) => levels[level]) };
  });

  const allOpen = open.size === sections.length;
  const anyLocked = withState.some((section) => section.all.some((item) => item.locked));
  const toggleSection = (resource: string, isOpen: boolean) =>
    setOpen((current) => {
      const next = new Set(current);
      if (isOpen) next.add(resource);
      else next.delete(resource);
      return next;
    });

  return (
    <div className="flex flex-col gap-2">
      {anyLocked && lockedHint ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <LockIcon className="size-3 shrink-0" aria-hidden />
          {lockedHint}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-lg border" role="group" aria-label={t("common.ruxsatlar")}>
        <div className="grid grid-cols-[minmax(0,1fr)] items-center border-b bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground sm:grid-cols-[minmax(0,1fr)_repeat(3,8rem)]">
          <span className="flex items-center gap-2">
            {t("common.bolim")}<Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto h-7 px-2 text-xs font-normal text-muted-foreground sm:mr-4 sm:ml-0"
              onClick={() => setOpen(allOpen ? new Set() : new Set(sections.map((s) => s.resource)))}
            >
              {allOpen ? t("shared.permissionMatrix.hammasiniYopish") : t("shared.permissionMatrix.hammasiniOchish")}
            </Button>
          </span>
          {PERMISSION_LEVELS.map((level) => (
            <LevelCell
              key={level}
              id={`${idPrefix}-all-${level}`}
              level={level}
              items={withState.flatMap((section) => section.levels[level])}
              bulk={bulk}
              disabled={disabled}
              onChange={onChange}
              className="hidden sm:flex"
              title={t("shared.permissionMatrix.barchaBolimlarda", { value: getPermissionLevelLabel(t, level).toLowerCase() })}
              label={
                <span className="flex items-center gap-1.5">
                  <span className={cn("size-1.5 rounded-full", levelDots[level])} aria-hidden />
                  {getPermissionLevelLabel(t, level)}
                </span>
              }
            />
          ))}
        </div>

        <ul className="divide-y">
          {withState.map((section) => {
            const isOpen = open.has(section.resource);
            const checked = section.all.filter((item) => item.checked).length;
            return (
              <li key={section.resource}>
                <Collapsible
                  open={isOpen}
                  onOpenChange={(next) => toggleSection(section.resource, next)}
                >
                  <div className="grid grid-cols-[minmax(0,1fr)] items-center px-3 sm:grid-cols-[minmax(0,1fr)_repeat(3,8rem)]">
                    <CollapsibleTrigger asChild>
                      <button
                        type="button"
                        className="-mx-1.5 flex min-h-10 items-center gap-2 rounded-md px-1.5 text-left font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <ChevronRightIcon
                          className={cn(
                            "size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
                            isOpen && "rotate-90",
                          )}
                          aria-hidden
                        />
                        <span className="truncate">{section.label}</span>
                        <span
                          className={cn(
                            "ml-auto pr-3 text-xs font-normal tabular-nums sm:ml-0",
                            checked ? "text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {checked}/{section.all.length}
                        </span>
                      </button>
                    </CollapsibleTrigger>
                    {PERMISSION_LEVELS.map((level) => (
                      <LevelCell
                        key={level}
                        id={`${idPrefix}-${section.resource}-${level}`}
                        level={level}
                        items={section.levels[level]}
                        bulk={bulk}
                        disabled={disabled}
                        onChange={onChange}
                        label={`${section.label}: ${getPermissionLevelLabel(t, level).toLowerCase()}`}
                        srOnlyLabel
                        className="hidden sm:flex"
                      />
                    ))}
                  </div>

                  <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down motion-reduce:animate-none">
                    <div className="flex flex-col gap-3 border-t border-dashed bg-muted/20 py-3 pr-3 pl-9">
                      {bulk ? (
                        <SectionToggle
                          id={`${idPrefix}-${section.resource}-all`}
                          sectionLabel={section.label}
                          items={section.all}
                          disabled={disabled}
                          onChange={onChange}
                        />
                      ) : null}
                      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-3">
                        {PERMISSION_LEVELS.map((level) =>
                          section.levels[level].length ? (
                            <PermissionList
                              key={level}
                              idPrefix={`${idPrefix}-${section.resource}`}
                              level={level}
                              items={section.levels[level]}
                              bulk={bulk}
                              disabled={disabled}
                              onChange={onChange}
                            />
                          ) : (
                            // Keep the three columns in place when a level is empty.
                            <div key={level} className="hidden sm:block" aria-hidden />
                          ),
                        )}
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/**
 * A checkbox over many permissions: on when all are on, a dash when some are. Clicking adds
 * the missing changeable ones; from fully on, it clears what can be cleared.
 */
function bulkToggle(items: Item[], bulk: boolean, disabled: boolean) {
  const changeable = items.filter((item) => !item.disabled);
  const checkedCount = items.filter((item) => item.checked).length;
  return {
    checkedCount,
    state:
      checkedCount === 0 ? false : checkedCount === items.length ? true : ("indeterminate" as const),
    off: !bulk || disabled || changeable.length === 0,
    keys: changeable.map((item) => item.key),
    turnOn: !changeable.every((item) => item.checked),
  };
}

/** A level's checkbox: on when all its changeable items are on, a dash when some are. */
function LevelCell({
  id,
  level,
  items,
  bulk,
  disabled,
  onChange,
  label,
  srOnlyLabel = false,
  className,
  title,
}: {
  id: string;
  level: PermissionLevel;
  items: Item[];
  bulk: boolean;
  disabled: boolean;
  onChange: (keys: string[], on: boolean) => void;
  label: React.ReactNode;
  srOnlyLabel?: boolean;
  className?: string;
  title?: string;
}) {
  if (items.length === 0) {
    return (
      <span className={cn("items-center text-muted-foreground/60", className)} aria-hidden>
        {srOnlyLabel ? "—" : label}
      </span>
    );
  }

  const { checkedCount, state, off, keys, turnOn } = bulkToggle(items, bulk, disabled);

  return (
    <span className={cn("flex items-center gap-2", className)} data-level={level} title={title}>
      <Checkbox
        id={id}
        checked={state}
        disabled={off}
        onCheckedChange={() => onChange(keys, turnOn)}
      />
      <label htmlFor={id} className={cn(srOnlyLabel && "sr-only", !off && "cursor-pointer")}>
        {label}
      </label>
      {srOnlyLabel ? (
        <span
          className={cn(
            "text-xs tabular-nums",
            checkedCount ? "text-foreground" : "text-muted-foreground",
          )}
          aria-hidden
        >
          {checkedCount}/{items.length}
        </span>
      ) : null}
    </span>
  );
}

/** "Select all" for one opened section: every level, this section only. */
function SectionToggle({
  id,
  sectionLabel,
  items,
  disabled,
  onChange,
}: {
  id: string;
  sectionLabel: string;
  items: Item[];
  disabled: boolean;
  onChange: (keys: string[], on: boolean) => void;
}) {
  const t = useTranslations();
  const { checkedCount, state, off, keys, turnOn } = bulkToggle(items, true, disabled);
  return (
    <div className="flex items-center gap-2 border-b pb-3">
      <Checkbox
        id={id}
        checked={state}
        disabled={off}
        aria-label={t("shared.permissionMatrix.selectAllIn", { section: sectionLabel })}
        onCheckedChange={() => onChange(keys, turnOn)}
      />
      <label
        htmlFor={id}
        className={cn("text-sm font-medium", off ? "text-muted-foreground" : "cursor-pointer")}
      >
        {t("shared.sectionToggle.hammasiniTanlash")}
      </label>
      <span className="text-xs text-muted-foreground tabular-nums">
        {checkedCount}/{items.length}
      </span>
    </div>
  );
}

function PermissionList({
  idPrefix,
  level,
  items,
  bulk,
  disabled,
  onChange,
}: {
  idPrefix: string;
  level: PermissionLevel;
  items: Item[];
  bulk: boolean;
  disabled: boolean;
  onChange: (keys: string[], on: boolean) => void;
}) {
  const t = useTranslations();
  const toggle = bulkToggle(items, bulk, disabled);
  const levelId = `${idPrefix}-level-${level}`;
  const heading = (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-1.5 rounded-full", levelDots[level])} aria-hidden />
      {getPermissionLevelLabel(t, level)}
    </span>
  );
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-xs font-medium text-muted-foreground">
        {bulk ? (
          // This level in this section only (the row's cells are hidden on phones).
          <span className="flex items-center gap-2">
            <Checkbox
              id={levelId}
              checked={toggle.state}
              disabled={toggle.off}
              onCheckedChange={() => onChange(toggle.keys, toggle.turnOn)}
            />
            <label htmlFor={levelId} className={cn(!toggle.off && "cursor-pointer")}>
              {heading}
            </label>
          </span>
        ) : (
          heading
        )}
      </legend>
      {items.map((item) => {
        const id = `${idPrefix}-${item.key}`;
        const off = disabled || !!item.disabled;
        return (
          <div key={item.key} className="flex items-start gap-2">
            <Checkbox
              id={id}
              className="mt-0.5"
              checked={item.checked}
              disabled={off}
              onCheckedChange={(value) => onChange([item.key], value === true)}
            />
            <label
              htmlFor={id}
              title={item.fullLabel}
              className={cn("text-sm leading-snug", off ? "text-muted-foreground" : "cursor-pointer")}
            >
              {item.label}
              {item.locked ? (
                <LockIcon className="ml-1 inline size-3 align-[-1px]" aria-label={t("shared.permissionList.sizdaYoq")} />
              ) : null}
              {item.note ? (
                <span className="ml-1.5 text-xs text-muted-foreground">{item.note}</span>
              ) : null}
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}

function toSections(t: Translator, catalogue: readonly PermissionGroupDto[]): Section[] {
  return [...catalogue]
    .sort((a, b) => comparePermissionGroups(a.resource, b.resource))
    .map((group) => {
      const levels: Record<PermissionLevel, Item[]> = { read: [], write: [], delete: [] };
      const sorted = [...group.permissions].sort((a, b) => comparePermissionKeys(a.key, b.key));
      for (const permission of sorted) {
        levels[getPermissionLevel(permission.key)].push({
          key: permission.key,
          label: getPermissionShortLabel(t, permission.key, permission.description),
          fullLabel: getPermissionLabel(t, permission.key, permission.description),
          checked: false,
        });
      }
      return {
        resource: group.resource,
        label: getPermissionGroupLabel(t, group.resource),
        levels,
        all: PERMISSION_LEVELS.flatMap((level) => levels[level]),
      };
    });
}

/** Placeholder while the catalogue loads. */
export function PermissionMatrixSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col divide-y rounded-lg border" aria-busy>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3 px-3 py-3">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ml-auto h-4 w-48" />
        </div>
      ))}
    </div>
  );
}
