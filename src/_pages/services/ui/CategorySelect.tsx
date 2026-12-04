"use client";

import { useQuery } from "@tanstack/react-query";
import { serviceQueries, type ServiceCategoryRef } from "@/entities/service";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

/** Radix Select items can't have an empty value. */
const ALL = "all";

type CategorySelectProps = {
  id?: string;
  value: number | null;
  onChange: (categoryId: number | null) => void;
  /** A filter: offers "Barcha kategoriyalar" (`null`). */
  allLabel?: string;
  /** A service's own category that has been archived since: shown, not offered. */
  current?: ServiceCategoryRef | null;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  ref?: React.Ref<HTMLButtonElement>;
};

/** Active service categories, by name (handoff §9). */
export function CategorySelect({
  id,
  value,
  onChange,
  allLabel,
  current,
  disabled,
  invalid,
  className,
  ref,
}: CategorySelectProps) {
  const categories = useQuery(serviceQueries.categories());
  const items = categories.data ?? [];
  const archivedCurrent =
    current && !items.some((category) => category.id === current.id) ? current : null;
  const selected = value ? String(value) : allLabel ? ALL : "";
  const placeholder = categories.isError
    ? "Kategoriyalarni yuklab boʻlmadi"
    : !categories.data
      ? "Yuklanmoqda…"
      : items.length === 0
        ? "Kategoriyalar yoʻq"
        : "Kategoriyani tanlang";

  return (
    <Select
      value={selected}
      onValueChange={(next) => onChange(next === ALL ? null : Number(next))}
      disabled={disabled || (!allLabel && items.length === 0 && !archivedCurrent)}
    >
      <SelectTrigger
        ref={ref}
        id={id}
        aria-label={allLabel ? "Kategoriya" : undefined}
        aria-invalid={invalid || undefined}
        className={className}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {allLabel ? <SelectItem value={ALL}>{allLabel}</SelectItem> : null}
          {items.map((category) => (
            <SelectItem key={category.id} value={String(category.id)}>
              {category.name}
            </SelectItem>
          ))}
          {archivedCurrent ? (
            <SelectItem value={String(archivedCurrent.id)} disabled>
              {archivedCurrent.name} (arxivda)
            </SelectItem>
          ) : null}
          {/* A filter for a category that is no longer listed (old link) still shows a name. */}
          {allLabel && value && categories.data && !items.some((category) => category.id === value) ? (
            <SelectItem value={String(value)} disabled>
              Arxivdagi kategoriya
            </SelectItem>
          ) : null}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
