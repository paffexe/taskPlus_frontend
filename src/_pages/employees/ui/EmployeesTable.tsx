import { Archive, SearchX, Users } from "lucide-react";
import { getRoleLabel } from "@/shared/auth";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import type { UserListItemDto } from "../api/users";
import { hasActiveFilters, type EmployeeFilters } from "../model/employee-filters";

const columns = ["Xodim", "Telefon", "Boʻlim", "Rollar", "Holat"];

type EmployeesTableProps = {
  users: UserListItemDto[];
  filters: EmployeeFilters;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onResetFilters: () => void;
};

export function EmployeesTable({ users, filters, isUpdating, onResetFilters }: EmployeesTableProps) {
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
            {columns.map((column) => (
              <TableHead key={column}>{column}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{user.fullName}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {user.username ?? "Saytga kirish yoʻq"}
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
                        {getRoleLabel(role.key, role.name)}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <Muted>Rol yoʻq</Muted>
                )}
              </TableCell>
              <TableCell>
                <StatusBadge user={user} />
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
  if (user.archivedAt) {
    return (
      <Badge variant="secondary">
        <Archive data-icon="inline-start" />
        Arxivda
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
      {active ? "Faol" : "Nofaol"}
    </Badge>
  );
}

function EmployeesEmpty({
  filters,
  onResetFilters,
}: Pick<EmployeesTableProps, "filters" | "onResetFilters">) {
  const filtered = hasActiveFilters(filters);
  const archiveOnly = filters.archived === "true" && !filters.search && !filters.status && !filters.roleId;

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {archiveOnly ? <Archive /> : filtered ? <SearchX /> : <Users />}
        </EmptyMedia>
        <EmptyTitle>
          {archiveOnly ? "Arxiv boʻsh" : filtered ? "Hech narsa topilmadi" : "Hali xodimlar yoʻq"}
        </EmptyTitle>
        <EmptyDescription>
          {archiveOnly
            ? "Arxivlangan xodimlar shu yerda koʻrinadi."
            : filtered
              ? "Qidiruv yoki filtrlarni oʻzgartirib koʻring."
              : "Qoʻshilgan xodimlar shu yerda koʻrinadi."}
        </EmptyDescription>
      </EmptyHeader>
      {filtered ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            Filtrlarni tozalash
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
}

/** Placeholder rows while the first page loads. */
export function EmployeesTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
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
              {columns.map((column) => (
                <TableHead key={column}>{column}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }, (_, row) => (
              <TableRow key={row}>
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
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
