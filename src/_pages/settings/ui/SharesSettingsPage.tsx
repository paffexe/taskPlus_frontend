"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, PencilIcon, SearchIcon, ShieldX, UsersRound, XIcon } from "lucide-react";
import {
  SHARE_EMPLOYEES_PAGE_SIZE,
  SHARE_KINDS,
  ShareDialog,
  shareKindLabels,
  shareQueries,
  shareText,
  toShareBody,
  type ShareEmployee,
  type ShareKind,
  type ShareSortField,
} from "@/entities/share";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { employeeRoute } from "@/shared/config";
import { ID_ASC, type SortState } from "@/shared/lib/sorting";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { IconActionButton } from "@/shared/ui/icon-action-button";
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
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useSetEmployeeShare } from "../api/shares";

const SEARCH_DELAY_MS = 300;

/** Settings → manager shares (handoff §11): each employee's usual share of order payments. */
export function SharesSettingsPage() {
  const { user } = useSession();
  if (!user) return null;
  // No page title: the sidebar already names the page.
  return hasPermission(user.permissions, "shares.read") ? (
    <SharesList
      canManage={hasPermission(user.permissions, "shares.manage")}
      canOpenEmployees={hasPermission(user.permissions, "users.read")}
    />
  ) : (
    <NoAccess />
  );
}

function SharesList({
  canManage,
  canOpenEmployees,
}: {
  canManage: boolean;
  canOpenEmployees: boolean;
}) {
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<ShareKind | null>(null);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortState<ShareSortField>>(ID_ASC);
  const sorting = {
    sort,
    fallback: ID_ASC as SortState<ShareSortField>,
    onChange: (next: SortState<ShareSortField>) => {
      setSort(next);
      setPage(1);
    },
  };
  // Kept while the dialog closes, so its text doesn't change on the way out.
  const [editing, setEditing] = useState<ShareEmployee | null>(null);
  const [open, setOpen] = useState(false);
  const setShare = useSetEmployeeShare();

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

  const query = useQuery(shareQueries.employees({ search, kind, sort, page }));
  const data = query.data;

  // The last row of the last page went away (its kind changed) → previous page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / SHARE_EMPLOYEES_PAGE_SIZE)) : null;
  if (lastPage && page > lastPage && !query.isPlaceholderData) setPage(lastPage);

  if (query.isError && query.error instanceof ApiError && query.error.status === 403) {
    return <NoAccess />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Masʼul menejer oʻz buyurtmalarining toʻlovlaridan qancha olishi. Ayrim buyurtma uchun
        boshqa ulushni buyurtma sahifasida belgilash mumkin.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <InputGroup className="w-full sm:w-72">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            className="[&::-webkit-search-cancel-button]:appearance-none"
            placeholder="Ism boʻyicha qidirish"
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
        <Tabs
          value={kind ?? "ALL"}
          onValueChange={(value) => {
            setKind(value === "ALL" ? null : (value as ShareKind));
            setPage(1);
          }}
          className="max-w-full overflow-x-auto overflow-y-hidden"
        >
          <TabsList aria-label="Ulush turi">
            <TabsTrigger value="ALL">Hammasi</TabsTrigger>
            {SHARE_KINDS.map((option) => (
              <TabsTrigger key={option} value={option}>
                {shareKindLabels[option]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {query.isError && !data ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Ulushlarni yuklab boʻlmadi</AlertTitle>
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
      ) : !data ? (
        <div className="flex flex-col gap-2 rounded-lg border p-4" aria-busy>
          {Array.from({ length: 6 }, (_, row) => (
            <Skeleton key={row} className="h-9 w-full" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersRound />
            </EmptyMedia>
            <EmptyTitle>Hech kim topilmadi</EmptyTitle>
            <EmptyDescription>
              {search ? "Boshqa ism bilan qidirib koʻring." : "Bunday ulushli xodim yoʻq."}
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
                <SortableTableHead field="fullName" sorting={sorting}>
                  Xodim
                </SortableTableHead>
                <TableHead>Ulushi</TableHead>
                {canManage ? (
                  <TableHead>
                    <span className="sr-only">Amallar</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((employee) => {
                const share = shareText(employee.setting);
                return (
                  <TableRow key={employee.id}>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {employee.id}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <div className="flex flex-wrap items-center gap-2">
                        {canOpenEmployees ? (
                          <Link
                            href={employeeRoute(employee.id)}
                            className="font-medium underline-offset-4 hover:underline"
                          >
                            {employee.fullName}
                          </Link>
                        ) : (
                          <span className="font-medium">{employee.fullName}</span>
                        )}
                        {employee.active ? null : <Badge variant="secondary">Nofaol</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {employee.setting.kind === "NONE" ? (
                        <span className="text-muted-foreground">{share.main}</span>
                      ) : (
                        <div className="flex flex-col">
                          <span className="tabular-nums">{share.main}</span>
                          <span className="text-xs text-muted-foreground">
                            {employee.setting.kind === "FIXED" ? "Har bir buyurtma uchun. " : null}
                            {share.detail}
                          </span>
                        </div>
                      )}
                    </TableCell>
                    {canManage ? (
                      <TableCell className="w-0 text-right">
                        <IconActionButton
                          label="Ulushini oʻzgartirish"
                          tone="info"
                          onClick={() => {
                            setEditing(employee);
                            setOpen(true);
                          }}
                        >
                          <PencilIcon />
                        </IconActionButton>
                      </TableCell>
                    ) : null}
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
          pageSize={SHARE_EMPLOYEES_PAGE_SIZE}
          total={data.total}
          isUpdating={query.isPlaceholderData}
          onPageChange={(next) => {
            setPage(next);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : null}
      {editing ? (
        <ShareDialog
          open={open}
          onOpenChange={setOpen}
          title={editing.fullName}
          description="Buyurtma toʻlovlaridan odatdagi ulushi. Yangi ulush keyingi toʻlovlardan boshlab hisoblanadi."
          setting={editing.setting}
          order={null}
          onSave={async (values) => {
            const { choice } = values;
            // An employee's share is always one of the kinds.
            if (choice === "OWN") return;
            await setShare.mutateAsync({
              userId: editing.id,
              body: toShareBody({ ...values, choice }, { withCurrency: true }),
            });
          }}
        />
      ) : null}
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
        <EmptyDescription>Menejer ulushlarini koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
