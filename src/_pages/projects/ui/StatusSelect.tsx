"use client";

import { useQuery } from "@tanstack/react-query";
import { projectQueries } from "@/entities/project";
import { cn } from "@/shared/lib/cn";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useTranslations } from "next-intl";

/** Radix Select items can't have an empty value. */
const ALL = "all";

type StatusSelectProps = {
  id?: string;
  value: number | null;
  onChange: (statusId: number | null) => void;
  /** A filter: offers "Barcha statuslar" (`null`). */
  allLabel?: string;
  /** A project's own status that has been archived since: shown, not offered. */
  current?: { id: number; name: string } | null;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
};

/** Active project statuses in their list order (handoff §8). */
export function StatusSelect({
  id,
  value,
  onChange,
  allLabel,
  current,
  disabled,
  invalid,
  className,
}: StatusSelectProps) {
  const t = useTranslations();
  const statuses = useQuery(projectQueries.statuses());
  const items = statuses.data ?? [];
  const archivedCurrent = current && !items.some((status) => status.id === current.id) ? current : null;
  const selected = value ? String(value) : allLabel ? ALL : "";

  return (
    <Select
      value={selected}
      onValueChange={(next) => onChange(next === ALL ? null : Number(next))}
      disabled={disabled || (!statuses.data && !allLabel)}
    >
      <SelectTrigger
        id={id}
        aria-label={allLabel ? t("common.status") : undefined}
        aria-invalid={invalid || undefined}
        className={cn(className)}
      >
        <SelectValue placeholder={statuses.isError ? t("projects.statusSelect.statuslarniYuklabBolmadi") : t("common.yuklanmoqda")} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {allLabel ? <SelectItem value={ALL}>{allLabel}</SelectItem> : null}
          {items.map((status) => (
            <SelectItem key={status.id} value={String(status.id)}>
              {status.name}
            </SelectItem>
          ))}
          {archivedCurrent ? (
            <SelectItem value={String(archivedCurrent.id)} disabled>
              {t("projects.statusSelect.arxivda", { name: archivedCurrent.name })}
            </SelectItem>
          ) : null}
          {/* A filter for a status that is no longer listed (old link) still shows a name. */}
          {allLabel && value && statuses.data && !items.some((status) => status.id === value) ? (
            <SelectItem value={String(value)} disabled>
              {t("projects.statusSelect.arxivdagiStatus")}
            </SelectItem>
          ) : null}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** The default status (new projects get it), once the statuses load. */
export function useDefaultStatusId(): number | null {
  const statuses = useQuery(projectQueries.statuses());
  return statuses.data?.find((status) => status.isDefault)?.id ?? null;
}
