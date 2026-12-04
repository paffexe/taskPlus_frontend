import { Archive, Briefcase, SearchX } from "lucide-react";
import type { ServiceListItem, ServiceSortField } from "@/entities/service";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
import { formatMoney } from "@/shared/lib/money";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/empty";
import { Skeleton } from "@/shared/ui/skeleton";
import { SortableTableHead, type TableSorting } from "@/shared/ui/sortable-table-head";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { hasActiveServiceFilters, type ServiceFilters } from "../model/service-filters";
import { ServiceRowActions } from "./ServiceRowActions";

const ACTIONS_COLUMN = "Amallar";

type ServicesTableProps = {
  services: ServiceListItem[];
  permissions: readonly string[];
  filters: ServiceFilters;
  sorting: TableSorting<ServiceSortField>;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
  /** Opens the service (its form, or its details for who can't edit). */
  onOpen: (service: ServiceListItem) => void;
  onFilterCategory: (categoryId: number) => void;
  /** Empty list without filters: what to do first (add a service, or a category). */
  emptyAction?: React.ReactNode;
  /** Empty list without filters, and no categories yet. */
  noCategories: boolean;
};

export function ServicesTable({
  services,
  permissions,
  filters,
  sorting,
  isUpdating,
  onResetFilters,
  onOpen,
  onFilterCategory,
  emptyAction,
  noCategories,
}: ServicesTableProps) {
  if (services.length === 0) {
    return (
      <ServicesEmpty
        filters={filters}
        onResetFilters={onResetFilters}
        emptyAction={emptyAction}
        noCategories={noCategories}
      />
    );
  }

  return (
    <div
      className={cn("rounded-lg border transition-opacity", isUpdating && "opacity-60")}
      aria-busy={isUpdating}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <SortableTableHead field="id" sorting={sorting} className="w-0">
              ID
            </SortableTableHead>
            <SortableTableHead field="name" sorting={sorting}>
              Xizmat
            </SortableTableHead>
            <TableHead className="hidden sm:table-cell">Kategoriya</TableHead>
            <TableHead className="text-right">Standart narx</TableHead>
            <SortableTableHead field="createdAt" sorting={sorting} className="hidden lg:table-cell">
              Qoʻshilgan
            </SortableTableHead>
            <TableHead>
              <span className="sr-only">{ACTIONS_COLUMN}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {services.map((service) => (
            // The name button stretches over the whole row, so any click on it opens the service.
            <TableRow key={service.id} className="relative cursor-pointer">
              <TableCell className="text-muted-foreground tabular-nums">{service.id}</TableCell>
              <TableCell className="whitespace-normal">
                <ServiceName service={service} onOpen={() => onOpen(service)} />
              </TableCell>
              <TableCell className="hidden whitespace-normal sm:table-cell">
                <button
                  type="button"
                  className="relative z-10 text-left underline decoration-transparent underline-offset-4 outline-none hover:decoration-current focus-visible:decoration-current"
                  title="Shu kategoriyadagi xizmatlar"
                  onClick={() => onFilterCategory(service.category.id)}
                >
                  {service.category.name}
                </button>
              </TableCell>
              <TableCell className="text-right whitespace-nowrap tabular-nums">
                <Price service={service} />
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                {formatDate(service.createdAt)}
              </TableCell>
              <TableCell className="w-0">
                <ServiceRowActions
                  service={service}
                  permissions={permissions}
                  onEdit={() => onOpen(service)}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** "5 000 000 UZS", or that the price is agreed with each order. */
export function Price({ service }: { service: Pick<ServiceListItem, "defaultPrice" | "currency"> }) {
  return service.defaultPrice && service.currency ? (
    <span>{formatMoney(service.defaultPrice, service.currency)}</span>
  ) : (
    <span className="text-muted-foreground">Kelishiladi</span>
  );
}

function ServiceName({ service, onOpen }: { service: ServiceListItem; onOpen: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:flex"
      >
        <Briefcase className="size-4" />
      </span>
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="text-left font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {service.name}
          </button>
          {service.archivedAt ? (
            <Badge variant="secondary">
              <Archive data-icon="inline-start" />
              Arxivda
            </Badge>
          ) : null}
        </div>
        {/* Phones have no category column: say it under the name. */}
        <span className="truncate text-xs text-muted-foreground sm:hidden">
          {service.category.name}
        </span>
      </div>
    </div>
  );
}

function ServicesEmpty({
  filters,
  onResetFilters,
  emptyAction,
  noCategories,
}: Pick<ServicesTableProps, "filters" | "onResetFilters" | "emptyAction" | "noCategories">) {
  const filtered = hasActiveServiceFilters(filters);
  const archiveOnly = filters.archived === "true" && !filters.search && !filters.categoryId;

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {archiveOnly ? <Archive /> : filtered ? <SearchX /> : <Briefcase />}
        </EmptyMedia>
        <EmptyTitle>
          {archiveOnly ? "Arxiv boʻsh" : filtered ? "Hech narsa topilmadi" : "Hali xizmatlar yoʻq"}
        </EmptyTitle>
        <EmptyDescription>
          {archiveOnly
            ? "Arxivlangan xizmatlar shu yerda koʻrinadi."
            : filtered
              ? "Boshqa nom bilan qidirib koʻring yoki filtrlarni oʻzgartiring."
              : noCategories
                ? "Xizmat — kompaniya sotadigan ish turi: masalan, Landing page yoki Telegram bot. Har bir xizmat bitta kategoriyada boʻladi, shuning uchun avval kategoriya qoʻshing."
                : "Xizmat — kompaniya sotadigan ish turi: masalan, Landing page yoki Telegram bot. Buyurtmalar keyin xizmatlarga bogʻlanadi."}
        </EmptyDescription>
      </EmptyHeader>
      {filtered && !archiveOnly ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            Filtrlarni tozalash
          </Button>
        </EmptyContent>
      ) : !filtered && emptyAction ? (
        <EmptyContent>{emptyAction}</EmptyContent>
      ) : null}
    </Empty>
  );
}

/** Placeholder rows while the first page loads. */
export function ServicesTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {withToolbar ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-full sm:w-72" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-8 w-40" />
        </div>
      ) : null}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-0">ID</TableHead>
              <TableHead>Xizmat</TableHead>
              <TableHead className="hidden sm:table-cell">Kategoriya</TableHead>
              <TableHead className="text-right">Standart narx</TableHead>
              <TableHead className="hidden lg:table-cell">Qoʻshilgan</TableHead>
              <TableHead>
                <span className="sr-only">{ACTIONS_COLUMN}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }, (_, row) => (
              <TableRow key={row}>
                <TableCell>
                  <Skeleton className="h-3.5 w-6" />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-lg" />
                    <Skeleton className="h-3.5 w-36" />
                  </div>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Skeleton className="h-3.5 w-28" />
                </TableCell>
                <TableCell>
                  <Skeleton className="ml-auto h-3.5 w-24" />
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <Skeleton className="h-3.5 w-20" />
                </TableCell>
                <TableCell />
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
