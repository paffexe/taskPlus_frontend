import Link from "next/link";
import { Archive, SearchX, Users } from "lucide-react";
import { getRoleLabel } from "@/shared/auth";
import { employeeRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { getInitials } from "@/shared/lib/get-initials";
import { formatPhone } from "@/shared/lib/phone";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import type { UserListItemDto } from "../api/users";
import {
  hasActiveFilters,
  type EmployeeFilters,
  type EmployeeSortField,
} from "../model/employee-filters";
import { EmployeeRowActions } from "./EmployeeRowActions";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** Columns after "ID", which the backend can't sort by. */
const plainColumns = (t: Translator) => [t("employees.employeesTable.xodim"), t("employees.employeesTable.telefon"), t("employees.employeesTable.bolim"), t("employees.employeesTable.rollar"), t("employees.employeesTable.holat")];
/** Screen-reader name of the last (buttons) column. */
const ACTIONS_COLUMN = (t: Translator) => t("employees.employeesTable.amallar");

type EmployeesTableProps = {
  users: UserListItemDto[];
  /** The signed-in user: their permissions and id decide which row buttons show. */
  currentUser: { id: number; permissions: readonly string[] } | null;
  filters: EmployeeFilters;
  sorting: TableSorting<EmployeeSortField>;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
};

export function EmployeesTable({
  users,
  currentUser,
  filters,
  sorting,
  isUpdating,
  onResetFilters,
}: EmployeesTableProps) {
  const t = useTranslations();
  if (users.length === 0) {
    return <EmployeesEmpty filters={filters} onResetFilters={onResetFilters} />;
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
            {plainColumns(t).map((column) => (
              <TableHead key={column}>{column}</TableHead>
            ))}
            <TableHead>
              <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            // The name link stretches over the whole row, so any click on it opens the card.
            <TableRow key={user.id} className="relative cursor-pointer">
              <TableCell className="w-0 text-muted-foreground tabular-nums">{user.id}</TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-col">
                    <Link
                      href={employeeRoute(user.id)}
                      className="truncate font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
                    >
                      {user.fullName}
                    </Link>
                    <span className="truncate text-xs text-muted-foreground">
                      {user.username ?? t("employees.employeesTable.saytgaKirishYoq")}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">
                {user.phone ? formatPhone(user.phone) : <Muted>—</Muted>}
              </TableCell>
              <TableCell>
                {user.department || user.position ? (
                  <div className="flex flex-col">
                    <span>{user.department ?? "—"}</span>
                    {user.position ? (
                      <span className="text-xs text-muted-foreground">{user.position}</span>
                    ) : null}
                  </div>
                ) : (
                  <Muted>—</Muted>
                )}
              </TableCell>
              <TableCell>
                {user.roles.length ? (
                  <div className="flex flex-wrap gap-1">
                    {user.roles.map((role) => (
                      <Badge key={role.id} variant="secondary">
                        {getRoleLabel(t, role.key, role.name)}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <Muted>{t("employees.employeesTable.rolYoq")}</Muted>
                )}
              </TableCell>
              <TableCell>
                <StatusBadge user={user} />
              </TableCell>
              <TableCell className="w-0">
                {currentUser ? (
                  <EmployeeRowActions
                    user={user}
                    permissions={currentUser.permissions}
                    isSelf={user.id === currentUser.id}
                  />
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>;
}

function StatusBadge({ user }: { user: UserListItemDto }) {
  const t = useTranslations();
  if (user.archivedAt) {
    return (
      <Badge variant="secondary">
        <Archive data-icon="inline-start" />
        {t("common.arxivda")}
      </Badge>
    );
  }
  const active = user.status === "ACTIVE";
  return (
    <Badge variant="outline">
      <span
        aria-hidden
        className={cn("size-1.5 rounded-full", active ? "bg-success" : "bg-muted-foreground")}
      />
      {active ? t("common.faol") : t("common.nofaol")}
    </Badge>
  );
}

function EmployeesEmpty({
  filters,
  onResetFilters,
}: Pick<EmployeesTableProps, "filters" | "onResetFilters">) {
  const t = useTranslations();
  const filtered = hasActiveFilters(filters);
  const archiveOnly = filters.archived === "true" && !filters.search && !filters.status && !filters.roleId;

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {archiveOnly ? <Archive /> : filtered ? <SearchX /> : <Users />}
        </EmptyMedia>
        <EmptyTitle>
          {archiveOnly ? t("common.arxivBosh") : filtered ? t("common.hechNarsaTopilmadi") : t("employees.employeesEmpty.haliXodimlarYoq")}
        </EmptyTitle>
        <EmptyDescription>
          {archiveOnly
            ? t("employees.employeesEmpty.arxivlanganXodimlarShuYerda")
            : filtered
              ? t("employees.employeesEmpty.qidiruvYokiFiltrlarniOzgartirib")
              : t("employees.employeesEmpty.qoshilganXodimlarShuYerda")}
        </EmptyDescription>
      </EmptyHeader>
      {filtered ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            {t("common.filtrlarniTozalash")}
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
}

/** Placeholder rows while the first page loads. */
export function EmployeesTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {withToolbar ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-full sm:w-72" />
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-8 w-40" />
        </div>
      ) : null}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {["ID", ...plainColumns(t)].map((column) => (
                <TableHead key={column}>{column}</TableHead>
              ))}
              <TableHead>
                <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }, (_, row) => (
              <TableRow key={row}>
                <TableCell className="w-0">
                  <Skeleton className="h-3.5 w-6" />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-full" />
                    <div className="flex flex-col gap-1.5">
                      <Skeleton className="h-3.5 w-36" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Skeleton className="h-3.5 w-28" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-3.5 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-14 rounded-full" />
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
