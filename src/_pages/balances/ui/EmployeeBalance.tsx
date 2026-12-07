"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { HandCoinsIcon, SearchX, UserRoundIcon, XIcon } from "lucide-react";
import { shareBasis } from "@/entities/transaction";
import { TransactionFormDialog } from "@/features/manage-transaction";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { transactionRoute, transactionsRoutes } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
import { CURRENCIES, formatMoney, formatSignedMoney, negateMoney, type Currency } from "@/shared/lib/money";
import { BackButton } from "@/shared/ui/back-button";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { DatePicker } from "@/shared/ui/date-picker";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  EARNINGS_PAGE_SIZE,
  earningQueries,
  type EarningEntry,
  type EmployeeEarnings,
  type EntryFilters,
} from "../api/earnings";
import { BalanceAmount } from "./BalanceAmount";
import { LoadError, NoAccess, RowsSkeleton } from "./states";

const noFilters: EntryFilters = { currency: null, from: "", to: "", page: 1 };

/** One employee's balance per currency and everything that made it. */
export function EmployeeBalance({
  userId,
  own = false,
}: {
  userId: number;
  /** The user's own balance, opened from the sidebar: no way back to a list. */
  own?: boolean;
}) {
  const { user: me } = useSession();
  const permissions = me?.permissions ?? [];
  const [paying, setPaying] = useState(false);
  const query = useQuery(earningQueries.employee(userId));
  const status = query.error instanceof ApiError ? query.error.status : null;
  const back = own ? null : <BackButton fallbackHref={transactionsRoutes.balances} className="-mb-3" />;

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-6" aria-busy>
        {back}
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-28 max-w-md rounded-xl" />
        <RowsSkeleton />
      </div>
    );
  }
  if (query.isError && !query.data) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        {status === 403 ? (
          <NoAccess />
        ) : status === 404 || status === 400 ? (
          <EmployeeNotFound />
        ) : (
          <LoadError
            error={query.error}
            onRetry={() => void query.refetch()}
            busy={query.isFetching}
          />
        )}
      </div>
    );
  }

  const { user, balances } = query.data;
  return (
    <div className="flex flex-col gap-6">
      {back}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight">
            {own ? "Mening balansim" : user.fullName}
          </h1>
          {user.active ? null : <Badge variant="secondary">Nofaol</Badge>}
        </div>
        {hasPermission(permissions, "transactions.payout") ? (
          <>
            <Button onClick={() => setPaying(true)}>
              <HandCoinsIcon data-icon="inline-start" />
              Pul berish
            </Button>
            <TransactionFormDialog
              type="PAYOUT"
              user={user}
              // Whatever is owed, when it is in one currency only.
              currency={balances.length === 1 ? balances[0].currency : undefined}
              open={paying}
              onOpenChange={setPaying}
            />
          </>
        ) : null}
      </div>
      <BalanceCards balances={balances} />
      <Entries
        userId={userId}
        canOpen={hasScopedPermission(permissions, "transactions.read")}
      />
    </div>
  );
}

function BalanceCards({ balances }: { balances: EmployeeEarnings["balances"] }) {
  if (balances.length === 0) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {balances.map((balance) => (
        <Card key={balance.currency}>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Balans</span>
              <BalanceAmount
                balance={balance}
                className="text-2xl font-semibold tracking-tight whitespace-normal"
              />
            </div>
            <dl className="flex flex-col gap-1 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Ishlagan</dt>
                <dd className="tabular-nums">{formatMoney(balance.earned, balance.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Berilgan</dt>
                <dd className="tabular-nums">{formatMoney(balance.paidOut, balance.currency)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Entries({ userId, canOpen }: { userId: number; canOpen: boolean }) {
  const [filters, setFilters] = useState(noFilters);
  const change = (patch: Partial<EntryFilters>) =>
    setFilters((current) => ({ ...current, page: 1, ...patch }));
  const query = useQuery(earningQueries.entries(userId, filters));
  const data = query.data;
  const filtered = !!(filters.currency || filters.from || filters.to);

  return (
    <section className="flex flex-col gap-4" aria-label="Balans tarixi">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <h2 className="col-span-2 text-base font-medium sm:mr-auto">Tarix</h2>
        <Select
          value={filters.currency ?? "ALL"}
          onValueChange={(value) =>
            change({ currency: value === "ALL" ? null : (value as Currency) })
          }
        >
          <SelectTrigger className="col-span-2 w-full sm:w-42" aria-label="Valyuta">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="ALL">Barcha valyutalar</SelectItem>
              {CURRENCIES.map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {currency}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <DatePicker
          aria-label="Qaysi sanadan"
          value={filters.from}
          // A start after the end would find nothing: drop the end.
          onChange={(from) =>
            change(from && filters.to && from > filters.to ? { from, to: "" } : { from })
          }
          placeholder="Sanadan"
          clearable
          className="w-full sm:w-36"
        />
        <DatePicker
          aria-label="Qaysi sanagacha"
          value={filters.to}
          onChange={(to) =>
            change(to && filters.from && to < filters.from ? { to, from: "" } : { to })
          }
          placeholder="Sanagacha"
          clearable
          className="w-full sm:w-36"
        />
        {filtered ? (
          <Button
            variant="ghost"
            className="justify-self-start"
            onClick={() => setFilters(noFilters)}
          >
            <XIcon data-icon="inline-start" />
            Tozalash
          </Button>
        ) : null}
      </div>

      {query.isError && !data ? (
        <LoadError
          error={query.error}
          onRetry={() => void query.refetch()}
          busy={query.isFetching}
        />
      ) : !data ? (
        <RowsSkeleton />
      ) : data.items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">{filtered ? <SearchX /> : <HandCoinsIcon />}</EmptyMedia>
            <EmptyTitle>{filtered ? "Hech narsa topilmadi" : "Hali hech narsa yoʻq"}</EmptyTitle>
            <EmptyDescription>
              {filtered
                ? "Boshqa sana yoki valyutani tanlang."
                : "Toʻlovlardan olingan ulush va berilgan pul shu yerda koʻrinadi."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul
          className="divide-y rounded-lg border transition-opacity data-[updating=true]:opacity-60"
          data-updating={query.isPlaceholderData}
        >
          {data.items.map((entry) => (
            <EntryRow key={`${entry.kind}-${entry.transactionId}`} entry={entry} canOpen={canOpen} />
          ))}
        </ul>
      )}
      {data ? (
        <ListPagination
          page={filters.page}
          pageSize={EARNINGS_PAGE_SIZE}
          total={data.total}
          isUpdating={query.isPlaceholderData}
          onPageChange={(page) => change({ page })}
        />
      ) : null}
    </section>
  );
}

function EntryRow({ entry, canOpen }: { entry: EarningEntry; canOpen: boolean }) {
  const { title, detail } = entryText(entry);
  // As it changed the balance: a payout takes from it.
  const payout = entry.kind === "PAYOUT" || entry.kind === "PAYOUT_REVERSAL";
  const change = payout ? negateMoney(entry.amount) : entry.amount;
  return (
    <li
      className={cn(
        "relative flex items-center justify-between gap-4 px-4 py-3 text-sm",
        canOpen && "hover:bg-muted/50",
      )}
    >
      <div className="flex min-w-0 flex-col">
        {canOpen ? (
          <Link
            href={transactionRoute(entry.transactionId)}
            className="font-medium break-words outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {title}
          </Link>
        ) : (
          <span className="font-medium break-words">{title}</span>
        )}
        <span className="text-xs text-muted-foreground tabular-nums">
          {detail ? `${detail}, ` : ""}
          {formatDate(entry.paidAt)}
        </span>
      </div>
      <span
        className={cn(
          "font-medium whitespace-nowrap tabular-nums",
          !change.startsWith("-") && change !== "0" && "text-success",
        )}
      >
        {formatSignedMoney(change, entry.currency)}
      </span>
    </li>
  );
}

function entryText(entry: EarningEntry): { title: string; detail: string | null } {
  const order = entry.order?.moduleName ?? "Buyurtma";
  switch (entry.kind) {
    case "SHARE":
      return {
        title: `${order}: ulush`,
        detail: entry.basis ? shareBasis(entry.basis, entry.currency) : null,
      };
    case "SHARE_REVERSAL":
      return { title: `${order}: ulush qaytarildi`, detail: "Mijozga pul qaytarilgan" };
    case "PAYOUT":
      return { title: "Pul berildi", detail: null };
    case "PAYOUT_REVERSAL":
      return { title: "Berilgan pul qaytarildi", detail: null };
  }
}

export function EmployeeNotFound() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UserRoundIcon />
        </EmptyMedia>
        <EmptyTitle>Xodim topilmadi</EmptyTitle>
        <EmptyDescription>
          Havola notoʻgʻri yoki bu xodimning balansini koʻrishga ruxsatingiz yoʻq.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

