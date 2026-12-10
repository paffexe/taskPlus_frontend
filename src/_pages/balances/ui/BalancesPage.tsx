"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { HandCoinsIcon } from "lucide-react";
import { TransactionFormDialog } from "@/features/manage-transaction";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { balanceRoute } from "@/shared/config";
import { groupDigits } from "@/shared/lib/money";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { EARNINGS_PAGE_SIZE, earningQueries, type EmployeeEarnings } from "../api/earnings";
import { BalanceAmount } from "./BalanceAmount";
import { EmployeeBalance } from "./EmployeeBalance";
import { LoadError, NoAccess, RowsSkeleton } from "./states";
import { useTranslations } from "next-intl";

/**
 * Tranzaksiyalar → Xodimlar balansi: what each employee earned, got and is still owed. Those
 * who may see only their own get their own balance here.
 */
export function BalancesPage() {
  const { user } = useSession();
  if (!user) return null;
  if (hasPermission(user.permissions, "earnings.read.all")) {
    return <BalancesList canPayOut={hasPermission(user.permissions, "transactions.payout")} />;
  }
  return hasScopedPermission(user.permissions, "earnings.read") ? (
    <EmployeeBalance userId={user.id} own />
  ) : (
    <NoAccess />
  );
}

function BalancesList({ canPayOut }: { canPayOut: boolean }) {
  const t = useTranslations();
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState(false);
  const query = useQuery(earningQueries.list(page));
  const data = query.data;

  const lastPage = data ? Math.max(1, Math.ceil(data.total / EARNINGS_PAGE_SIZE)) : null;
  if (lastPage && page > lastPage && !query.isPlaceholderData) setPage(lastPage);

  if (query.error instanceof ApiError && query.error.status === 403) return <NoAccess />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t("balances.balancesList.xodimlarUlushdanQanchaIshlagani")}
        </p>
        {canPayOut ? (
          <>
            <Button onClick={() => setPaying(true)}>
              <HandCoinsIcon data-icon="inline-start" />
              {t("balances.balancesList.pulBerish")}
            </Button>
            <TransactionFormDialog type="PAYOUT" open={paying} onOpenChange={setPaying} />
          </>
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
            <EmptyMedia variant="icon">
              <HandCoinsIcon />
            </EmptyMedia>
            <EmptyTitle>{t("balances.balancesList.balanslarYoq")}</EmptyTitle>
            <EmptyDescription>
              {t("balances.balancesList.xodimTolovdanUlushOlgach")}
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
                <TableHead>{t("common.xodim")}</TableHead>
                <TableHead className="hidden text-right sm:table-cell">{t("balances.balancesList.ishlagan")}</TableHead>
                <TableHead className="hidden text-right sm:table-cell">{t("balances.balancesList.berilgan")}</TableHead>
                <TableHead className="text-right">{t("common.balans")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((row) => (
                <BalanceRow key={row.user.id} row={row} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {data ? (
        <ListPagination
          page={page}
          pageSize={EARNINGS_PAGE_SIZE}
          total={data.total}
          isUpdating={query.isPlaceholderData}
          onPageChange={(next) => {
            setPage(next);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : null}
    </div>
  );
}

/** One line per currency, so the columns line up. */
function BalanceRow({ row }: { row: EmployeeEarnings }) {
  const t = useTranslations();
  return (
    // The name link stretches over the whole row, so any click on it opens the history.
    <TableRow className="relative cursor-pointer">
      <TableCell className="whitespace-normal">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={balanceRoute(row.user.id)}
            className="font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {row.user.fullName}
          </Link>
          {row.user.active ? null : <Badge variant="secondary">{t("common.nofaol")}</Badge>}
        </div>
      </TableCell>
      <TableCell className="hidden text-right text-muted-foreground tabular-nums sm:table-cell">
        {row.balances.map((balance) => (
          <div key={balance.currency}>{groupDigits(balance.earned)}</div>
        ))}
      </TableCell>
      <TableCell className="hidden text-right text-muted-foreground tabular-nums sm:table-cell">
        {row.balances.map((balance) => (
          <div key={balance.currency}>{groupDigits(balance.paidOut)}</div>
        ))}
      </TableCell>
      <TableCell className="text-right">
        {row.balances.map((balance) => (
          <div key={balance.currency}>
            <BalanceAmount balance={balance} />
          </div>
        ))}
      </TableCell>
    </TableRow>
  );
}
