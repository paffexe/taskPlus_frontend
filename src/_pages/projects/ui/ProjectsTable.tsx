import Link from "next/link";
import { Archive, CornerDownRight, FolderKanban, SearchX } from "lucide-react";
import { ManagerName } from "@/entities/manager";
import type { ProjectListItem, ProjectSortField } from "@/entities/project";
import { clientRoute, projectRoute, routes } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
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
import {
  hasActiveProjectFilters,
  serializeProjectFilters,
  type ProjectFilters,
} from "../model/project-filters";
import { ProjectRowActions } from "./ProjectRowActions";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const ACTIONS_COLUMN = (t: Translator) => t("projects.projectsTable.amallar");

type ProjectsTableProps = {
  projects: ProjectListItem[];
  permissions: readonly string[];
  filters: ProjectFilters;
  sorting: TableSorting<ProjectSortField>;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
  /** Empty list without filters: the first project is added from here. */
  createAction?: React.ReactNode;
};

export function ProjectsTable({
  projects,
  permissions,
  filters,
  sorting,
  isUpdating,
  onResetFilters,
  createAction,
}: ProjectsTableProps) {
  const t = useTranslations();
  if (projects.length === 0) {
    return (
      <ProjectsEmpty filters={filters} onResetFilters={onResetFilters} createAction={createAction} />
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
              {t("common.id")}
            </SortableTableHead>
            <SortableTableHead field="name" sorting={sorting}>
              {t("common.loyiha")}
            </SortableTableHead>
            <TableHead className="hidden md:table-cell">{t("common.mijoz")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("common.menejer")}</TableHead>
            <TableHead>{t("common.status")}</TableHead>
            <SortableTableHead field="createdAt" sorting={sorting} className="hidden lg:table-cell">
              {t("common.qoshilgan")}
            </SortableTableHead>
            <TableHead>
              <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((project) => (
            // The name link stretches over the whole row, so any click on it opens the card.
            <TableRow key={project.id} className="relative cursor-pointer">
              <TableCell className="text-muted-foreground tabular-nums">{project.id}</TableCell>
              <TableCell className="whitespace-normal">
                <ProjectName project={project} />
              </TableCell>
              <TableCell className="hidden whitespace-normal md:table-cell">
                <ClientCell client={project.client} />
              </TableCell>
              <TableCell className="hidden whitespace-normal sm:table-cell">
                <Link
                  href={`${routes.projects}?${serializeProjectFilters({ managerId: project.manager.id })}`}
                  className="relative z-10 underline decoration-transparent underline-offset-4 hover:decoration-current"
                >
                  <ManagerName manager={project.manager} />
                </Link>
              </TableCell>
              <TableCell>
                <Badge variant="secondary">{project.status.name}</Badge>
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                {formatDate(project.createdAt)}
              </TableCell>
              <TableCell className="w-0">
                <ProjectRowActions project={project} permissions={permissions} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ProjectName({ project }: { project: ProjectListItem }) {
  const t = useTranslations();
  const archived = !!project.archivedAt || !!project.client.archivedAt;
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:flex"
      >
        <FolderKanban className="size-4" />
      </span>
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={projectRoute(project.id)}
            className="font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {project.name}
          </Link>
          {archived ? (
            <Badge variant="secondary">
              <Archive data-icon="inline-start" />
              {project.archivedAt ? t("common.arxivda") : t("common.mijozArxivda")}
            </Badge>
          ) : null}
        </div>
        {/* Phones and tablets have no client column: say it under the name. */}
        <span className="truncate text-xs text-muted-foreground md:hidden">
          {project.client.name}
          <span className="sm:hidden">, {project.manager.fullName}</span>
        </span>
      </div>
    </div>
  );
}

/** The project's client (a link to its card), and the head company of a branch. */
function ClientCell({ client }: { client: ProjectListItem["client"] }) {
  return (
    <div className="flex min-w-0 flex-col">
      <Link
        href={clientRoute(client.id)}
        className="relative z-10 w-fit underline decoration-border underline-offset-4 hover:decoration-current"
      >
        {client.name}
      </Link>
      {client.parent ? (
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <CornerDownRight className="size-3 shrink-0" />
          <Link
            href={clientRoute(client.parent.id)}
            className="relative z-10 truncate underline-offset-4 hover:text-foreground hover:underline"
          >
            {client.parent.name}
          </Link>
        </span>
      ) : null}
    </div>
  );
}

function ProjectsEmpty({
  filters,
  onResetFilters,
  createAction,
}: Pick<ProjectsTableProps, "filters" | "onResetFilters" | "createAction">) {
  const t = useTranslations();
  const filtered = hasActiveProjectFilters(filters);
  const archiveOnly =
    filters.archived === "true" &&
    !filters.search &&
    !filters.clientId &&
    !filters.managerId &&
    !filters.statusId;
  // One client's projects with nothing else filtered: its first project can be added here.
  const clientOnly =
    !!filters.clientId &&
    !filters.search &&
    !filters.managerId &&
    !filters.statusId &&
    filters.archived === "false";

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {archiveOnly ? <Archive /> : filtered && !clientOnly ? <SearchX /> : <FolderKanban />}
        </EmptyMedia>
        <EmptyTitle>
          {archiveOnly
            ? t("common.arxivBosh")
            : clientOnly
              ? t("projects.projectsEmpty.buMijozdaHaliLoyiha")
              : filtered
                ? t("common.hechNarsaTopilmadi")
                : t("projects.projectsEmpty.haliLoyihalarYoq")}
        </EmptyTitle>
        <EmptyDescription>
          {archiveOnly
            ? t("projects.projectsEmpty.arxivlanganLoyihalarVaArxivdagi")
            : filtered && !clientOnly
              ? t("projects.projectsEmpty.boshqaNomBilanQidirib")
              : t("projects.projectsEmpty.loyihaMijozningDasturiYoki")}
        </EmptyDescription>
      </EmptyHeader>
      {clientOnly && createAction ? (
        <EmptyContent>{createAction}</EmptyContent>
      ) : filtered ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            {t("common.filtrlarniTozalash")}
          </Button>
        </EmptyContent>
      ) : createAction ? (
        <EmptyContent>{createAction}</EmptyContent>
      ) : null}
    </Empty>
  );
}

/** Placeholder rows while the first page loads. */
export function ProjectsTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {withToolbar ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-full sm:w-72" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-40" />
        </div>
      ) : null}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-0">{t("common.id")}</TableHead>
              <TableHead>{t("common.loyiha")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("common.mijoz")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("common.menejer")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("common.qoshilgan")}</TableHead>
              <TableHead>
                <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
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
                <TableCell className="hidden md:table-cell">
                  <Skeleton className="h-3.5 w-32" />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Skeleton className="h-3.5 w-28" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-16 rounded-full" />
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
