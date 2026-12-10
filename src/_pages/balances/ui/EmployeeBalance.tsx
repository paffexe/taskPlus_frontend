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
import type { Translator } from "@/shared/i18n";
import { useTranslations } from "next-intl";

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
  const t = useTranslations();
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
            {own ? t("balances.employeeBalance.meningBalansim") : user.fullName}
          </h1>
          {user.active ? null : <Badge variant="secondary">{t("common.nofaol")}</Badge>}
        </div>
        {hasPermission(permissions, "transactions.payout") ? (
          <>
            <Button onClick={() => setPaying(true)}>
              <HandCoinsIcon data-icon="inline-start" />
              {t("balances.employeeBalance.pulBerish")}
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
  const t = useTranslations();
  if (balances.length === 0) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {balances.map((balance) => (
        <Card key={balance.currency}>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">{t("common.balans")}</span>
              <BalanceAmount
                balance={balance}
                className="text-2xl font-semibold tracking-tight whitespace-normal"
              />
            </div>
            <dl className="flex flex-col gap-1 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{t("balances.balanceCards.ishlagan")}</dt>
                <dd className="tabular-nums">{formatMoney(balance.earned, balance.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{t("balances.balanceCards.berilgan")}</dt>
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
  const t = useTranslations();
  const [filters, setFilters] = useState(noFilters);
  const change = (patch: Partial<EntryFilters>) =>
    setFilters((current) => ({ ...current, page: 1, ...patch }));
  const query = useQuery(earningQueries.entries(userId, filters));
  const data = query.data;
  const filtered = !!(filters.currency || filters.from || filters.to);

  return (
    <section className="flex flex-col gap-4" aria-label={t("balances.entries.balansTarixi")}>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <h2 className="col-span-2 text-base font-medium sm:mr-auto">{t("common.tarix")}</h2>
        <Select
          value={filters.currency ?? "ALL"}
          onValueChange={(value) =>
            change({ currency: value === "ALL" ? null : (value as Currency) })
          }
        >
          <SelectTrigger className="col-span-2 w-full sm:w-42" aria-label={t("common.valyuta")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="ALL">{t("balances.entries.barchaValyutalar")}</SelectItem>
              {CURRENCIES.map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {currency}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <DatePicker
          aria-label={t("balances.entries.qaysiSanadan")}
          value={filters.from}
          // A start after the end would find nothing: drop the end.
          onChange={(from) =>
            change(from && filters.to && from > filters.to ? { from, to: "" } : { from })
          }
          placeholder={t("balances.entries.sanadan")}
          clearable
          className="w-full sm:w-36"
        />
        <DatePicker
          aria-label={t("balances.entries.qaysiSanagacha")}
          value={filters.to}
          onChange={(to) =>
            change(to && filters.from && to < filters.from ? { to, from: "" } : { to })
          }
          placeholder={t("balances.entries.sanagacha")}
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
            {t("common.tozalash")}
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
            <EmptyTitle>{filtered ? t("common.hechNarsaTopilmadi") : t("balances.entries.haliHechNarsaYoq")}</EmptyTitle>
            <EmptyDescription>
              {filtered
                ? t("balances.entries.boshqaSanaYokiValyutani")
                : t("balances.entries.tolovlardanOlinganUlushVa")}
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
  const t = useTranslations();
  const { title, detail } = entryText(t, entry);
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

function entryText(t: Translator, entry: EarningEntry): { title: string; detail: string | null } {
  const order = entry.order?.moduleName ?? t("balances.employeeBalance.buyurtma");
  switch (entry.kind) {
    case "SHARE":
      return {
        title: t("balances.employeeBalance.ulush", { order }),
        detail: entry.basis ? shareBasis(t, entry.basis, entry.currency) : null,
      };
    case "SHARE_REVERSAL":
      return { title: t("balances.employeeBalance.ulushQaytarildi", { order }), detail: t("balances.employeeBalance.detail") };
    case "PAYOUT":
      return { title: t("balances.employeeBalance.pulBerildi"), detail: null };
    case "PAYOUT_REVERSAL":
      return { title: t("balances.employeeBalance.berilganPulQaytarildi"), detail: null };
  }
}

export function EmployeeNotFound() {
  const t = useTranslations();
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UserRoundIcon />
        </EmptyMedia>
        <EmptyTitle>{t("balances.employeeNotFound.xodimTopilmadi")}</EmptyTitle>
        <EmptyDescription>
          {t("balances.employeeNotFound.havolaNotogriYokiBu")}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

