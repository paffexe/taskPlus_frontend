"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";
import { ArrowRightIcon, CircleAlert, HistoryIcon } from "lucide-react";
import { formatDateTime } from "@/shared/lib/format-date";
import { Alert, AlertAction, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { managerQueries, type ManagerChange, type ManagerRef } from "../api/managers";
import { useTranslations } from "next-intl";

/**
 * "Menejer tarixi": who managed the record, who changed it, when and why (newest first).
 * `queryKey` is the record's own key, so the history reloads with it.
 */
export function ManagerHistoryCard({ queryKey, path }: { queryKey: QueryKey; path: string }) {
  const t = useTranslations();
  const history = useInfiniteQuery(managerQueries.history(queryKey, path));
  const changes = history.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("manager.managerHistoryCard.menejerTarixi")}</CardTitle>
        <CardDescription>{t("manager.managerHistoryCard.masulMenejerKimEdi")}</CardDescription>
      </CardHeader>
      <CardContent>
        {history.isPending ? (
          <div className="flex flex-col gap-3" aria-busy>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : history.isError ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{t("manager.managerHistoryCard.tarixniYuklabBolmadi")}</AlertDescription>
            <AlertAction>
              <Button size="sm" variant="outline" onClick={() => history.refetch()}>
                {t("common.qaytaUrinish")}
              </Button>
            </AlertAction>
          </Alert>
        ) : changes.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <HistoryIcon className="size-4" />
            {t("manager.managerHistoryCard.haliMenejerTayinlanmagan")}
          </p>
        ) : (
          <ol className="flex flex-col">
            {changes.map((change) => (
              <HistoryRow key={change.id} change={change} />
            ))}
          </ol>
        )}
        {history.hasNextPage ? (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            disabled={history.isFetchingNextPage}
            onClick={() => history.fetchNextPage()}
          >
            {history.isFetchingNextPage ? <Spinner data-icon="inline-start" /> : null}
            {t("manager.managerHistoryCard.oldingilariniKorsatish")}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

function HistoryRow({ change }: { change: ManagerChange }) {
  const t = useTranslations();
  return (
    <li className="flex flex-col gap-1 border-b py-3 text-sm first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {change.from ? (
          <>
            <Person manager={change.from} />
            <ArrowRightIcon className="size-3.5 text-muted-foreground" aria-label={t("manager.historyRow.from")} />
            {change.to ? <Person manager={change.to} /> : <span className="text-muted-foreground">{t("manager.historyRow.menejersiz")}</span>}
          </>
        ) : change.to ? (
          <>
            <span className="text-muted-foreground">{t("manager.historyRow.tayinlandi")}</span>
            <Person manager={change.to} />
          </>
        ) : (
          <span className="text-muted-foreground">{t("common.menejerOlibTashlandi")}</span>
        )}
      </div>
      {change.reason ? <p className="whitespace-pre-line">{change.reason}</p> : null}
      <p className="text-xs text-muted-foreground tabular-nums">
        {formatDateTime(change.changedAt)}
        {", "}
        {change.changedBy
          ? (change.changedBy.fullName ?? t("common.ochirilganXodim"))
          : t("manager.historyRow.tizimTomonidan")}
      </p>
    </li>
  );
}

function Person({ manager }: { manager: ManagerRef }) {
  const t = useTranslations();
  return (
    <span className="font-medium">
      {manager.fullName}
      {manager.active ? null : <span className="font-normal text-muted-foreground"> {" "}{t("common.leftShort")}</span>}
    </span>
  );
}
