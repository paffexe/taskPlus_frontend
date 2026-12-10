"use client";

import type { ReactNode } from "react";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { nextSort, type SortState } from "@/shared/lib/sorting";
import { TableHead } from "./table";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { useTranslations } from "next-intl";

/** A table's order and how to change it, handed to each sortable header. */
export type TableSorting<F extends string> = {
  sort: SortState<F>;
  /** The list's own order: the third click on a header comes back to it. */
  fallback: SortState<F>;
  onChange: (sort: SortState<F>) => void;
};

type SortableTableHeadProps<F extends string> = {
  field: F;
  sorting: TableSorting<F>;
  children: ReactNode;
  /** For the header cell (`hidden md:table-cell`, `w-0`, `text-right`). */
  className?: string;
};

/**
 * A column header that sorts the table, as in Ant Design: the arrows show the current order
 * at a glance, a click goes ascending → descending → the default order.
 */
export function SortableTableHead<F extends string>({
  field,
  sorting,
  children,
  className,
}: SortableTableHeadProps<F>) {
  const t = useTranslations();
  const { sort, fallback, onChange } = sorting;
  const active = sort.field === field;
  const next = nextSort(sort, field, fallback);
  const hint =
    next.field !== field
      ? t("shared.sortableTableHead.saralashniBekorQilish")
      : next.order === "asc"
        ? t("shared.sortableTableHead.osishBoyichaSaralash")
        : t("shared.sortableTableHead.kamayishBoyichaSaralash");

  return (
    <TableHead
      className={className}
      aria-sort={active ? (sort.order === "asc" ? "ascending" : "descending") : undefined}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className={cn(
              "-mx-2 inline-flex h-8 items-center gap-1 rounded-md px-2 font-medium outline-none select-none",
              "hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50",
            )}
            onClick={() => onChange(next)}
          >
            {children}
            <span aria-hidden className="flex flex-col">
              <ChevronUpIcon
                strokeWidth={3}
                className={cn(
                  "-mb-0.5 size-3",
                  active && sort.order === "asc" ? "text-foreground" : "text-muted-foreground/40",
                )}
              />
              <ChevronDownIcon
                strokeWidth={3}
                className={cn(
                  "-mt-0.5 size-3",
                  active && sort.order === "desc" ? "text-foreground" : "text-muted-foreground/40",
                )}
              />
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent>{hint}</TooltipContent>
      </Tooltip>
    </TableHead>
  );
}
