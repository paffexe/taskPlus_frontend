"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, SearchIcon, ShieldX, UsersRound, XIcon } from "lucide-react";
import { ApiError, useSession, type AuthUserDto } from "@/shared/api";
import { SUPER_ADMIN_ROLE, getRoleLabel, toActor } from "@/shared/auth";
import { employeeRoute } from "@/shared/config";
import { getInitials } from "@/shared/lib/get-initials";
import { ID_ASC, type SortState } from "@/shared/lib/sorting";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/shared/ui/input-group";
import { ListPagination } from "@/shared/ui/list-pagination";
import { Skeleton } from "@/shared/ui/skeleton";
import { SortableTableHead } from "@/shared/ui/sortable-table-head";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import {
  LOGINS_PAGE_SIZE,
  loginsQueries,
  type LoginSortField,
  type LoginUserDto,
} from "../api/logins";
import { canManageLogins } from "../config/sections";
import { LoginRowActions } from "./LoginRowActions";
import { LoginSheet } from "./LoginSheet";

const SEARCH_DELAY_MS = 300;

/** Settings → website logins: who can sign in to the site, and their login (handoff §6). */
export function LoginsSettingsPage() {
  const { user } = useSession();
  if (!user) return null;

  return (
    // No page title: the sidebar already names the page. The list starts from `?q=` (the
    // employee card links here with a name).
    canManageLogins(user.permissions) ? (
      <Suspense fallback={<LoginsTableSkeleton />}>
        <LoginsList currentUser={user} />
      </Suspense>
    ) : (
      <NoAccess />
    )
  );
}

function LoginsList({ currentUser }: { currentUser: AuthUserDto }) {
  const urlSearch = useSearchParams().get("q")?.trim().slice(0, 100) ?? "";
  const [searchText, setSearchText] = useState(urlSearch);
  const [search, setSearch] = useState(urlSearch);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState<LoginSortField>>(ID_ASC);
  const sorting = {
    sort,
    fallback: ID_ASC,
    onChange: (next: SortState<LoginSortField>) => {
      setSort(next);
      setPage(1);
    },
  };
  const [editing, setEditing] = useState<LoginUserDto | null>(null);

  // Next keeps this page's state across navigations: a new `?q=` (the employee card's link)
  // replaces whatever was typed before.
  const [shownUrlSearch, setShownUrlSearch] = useState(urlSearch);
  if (urlSearch !== shownUrlSearch) {
    setShownUrlSearch(urlSearch);
    setSearchText(urlSearch);
    setSearch(urlSearch);
    setPage(1);
  }

  // Search after a short pause, not on every key press; a new search starts from page 1.
  useEffect(() => {
    const next = searchText.trim();
    if (next === search) return;
    const timer = setTimeout(() => {
      setSearch(next);
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const query = useQuery(loginsQueries.list({ search, sort, page }));
  const data = query.data;

  // The last row of the last page went away (e.g. archived elsewhere) → previous page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / LOGINS_PAGE_SIZE)) : null;
  if (lastPage && page > lastPage && !query.isPlaceholderData) setPage(lastPage);

  const actor = toActor(currentUser);

  const searchBox = (
    <InputGroup className="w-full sm:w-72">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        className="[&::-webkit-search-cancel-button]:appearance-none"
        placeholder="Ism, telefon yoki login"
        aria-label="Xodimlarni qidirish"
        maxLength={100}
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
      />
      {searchText ? (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Qidiruvni tozalash"
            onClick={() => setSearchText("")}
          >
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );

  if (query.isError && !data) {
    if (query.error instanceof ApiError && query.error.status === 403) return <NoAccess />;
    return (
      <div className="flex flex-col gap-4">
        {searchBox}
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Xodimlarni yuklab boʻlmadi</AlertTitle>
          <AlertDescription>
            {query.error instanceof ApiError
              ? "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring."
              : "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring."}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              variant="outline"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
            >
              Qayta urinish
            </Button>
          </AlertAction>
        </Alert>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {searchBox}
      {!data ? (
        <LoginsTableSkeleton />
      ) : data.items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersRound />
            </EmptyMedia>
            <EmptyTitle>{search ? "Hech kim topilmadi" : "Xodimlar yoʻq"}</EmptyTitle>
            <EmptyDescription>
              {search
                ? "Boshqa ism yoki login bilan qidirib koʻring."
                : "Avval “Xodimlar” sahifasida xodim qoʻshing."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div
          className="rounded-lg border transition-opacity data-[updating=true]:opacity-60"
          data-updating={query.isPlaceholderData}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead field="id" sorting={sorting} className="w-0">
                  ID
                </SortableTableHead>
                <TableHead>Xodim</TableHead>
                <TableHead className="hidden md:table-cell">Rol</TableHead>
                <TableHead>Login</TableHead>
                <TableHead>
                  <span className="sr-only">Amallar</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((employee) => {
                const isSelf = employee.id === currentUser.id;
                const job = [employee.position, employee.department].filter(Boolean).join(", ");
                const lockedReason =
                  !actor.isSuperAdmin &&
                  employee.roles.some((role) => role.key === SUPER_ADMIN_ROLE)
                    ? "super adminning loginini faqat super admin oʻzgartira oladi"
                    : null;
                return (
                  <TableRow key={employee.id}>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {employee.id}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <div className="flex items-center gap-3">
                        <Avatar className="hidden sm:flex">
                          <AvatarFallback>{getInitials(employee.fullName)}</AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-col">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={employeeRoute(employee.id)}
                              className="font-medium underline-offset-4 hover:underline"
                            >
                              {employee.fullName}
                            </Link>
                            {isSelf ? <Badge variant="outline">Siz</Badge> : null}
                            {employee.status === "INACTIVE" ? (
                              <Badge variant="secondary">Nofaol</Badge>
                            ) : null}
                          </div>
                          {job ? (
                            <span className="text-xs text-muted-foreground">{job}</span>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-normal md:table-cell">
                      {employee.roles.length > 0 ? (
                        employee.roles.map((role) => getRoleLabel(role.key, role.name)).join(", ")
                      ) : (
                        <span className="text-muted-foreground">Rolsiz</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {employee.username ? (
                        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                          {employee.username}
                        </code>
                      ) : (
                        <span className="text-muted-foreground">Login yoʻq</span>
                      )}
                    </TableCell>
                    <TableCell className="w-0 text-right">
                      <LoginRowActions
                        employee={employee}
                        isSelf={isSelf}
                        lockedReason={lockedReason}
                        onEdit={() => setEditing(employee)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {data ? (
        <ListPagination
          page={page}
          pageSize={LOGINS_PAGE_SIZE}
          total={data.total}
          isUpdating={query.isPlaceholderData}
          onPageChange={(next) => {
            setPage(next);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : null}
      <p className="text-sm text-muted-foreground">
        Arxivdagi xodimlar bu roʻyxatda yoʻq: login berish uchun avval ularni tiklang.
      </p>
      <LoginSheet employee={editing} onOpenChange={(open) => !open && setEditing(null)} />
    </div>
  );
}

function NoAccess() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldX />
        </EmptyMedia>
        <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
        <EmptyDescription>Xodimlarga login berish uchun ruxsatingiz yoʻq.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function LoginsTableSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-lg border p-4" aria-busy>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-5 w-24" />
        </div>
      ))}
    </div>
  );
}
