"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { CircleAlert, FileClock, HistoryIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { auditLogQueries } from "@/entities/audit-log";
import { ManagerHistoryCard } from "@/entities/manager";
import { orderQueries } from "@/entities/order";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { auditLogObjectRoute } from "@/shared/config";
import { Alert, AlertAction, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { AuditEntryList } from "@/widgets/audit-log";
import { useCurrentOrder } from "../model/order-context";

/**
 * "Tarix" tab (/orders/[id]/history): who was responsible for the order, and, for those who
 * may read the audit log, everything that happened to the order and its money.
 */
export function OrderHistory() {
  const order = useCurrentOrder();
  const { user } = useSession();
  const seesStory = !!user && hasPermission(user.permissions, "audit_logs.read");
  return (
    // The story is a wide table; the manager list reads better narrow.
    <div className="flex flex-col gap-6">
      {seesStory ? <OrderStoryCard orderId={order.id} updatedAt={order.updatedAt} /> : null}
      <div className="max-w-3xl">
        <ManagerHistoryCard
          queryKey={orderQueries.detail(order.id).queryKey}
          path={`/orders/${order.id}`}
        />
      </div>
    </div>
  );
}

/**
 * The order's story from the audit log, newest first (handoff §15). It reloads when the order
 * changes on this page (an edit, a status move), as the order's `updatedAt` shows.
 */
function OrderStoryCard({ orderId, updatedAt }: { orderId: number; updatedAt: string }) {
  const t = useTranslations();
  const story = useInfiniteQuery(auditLogQueries.orderStory(orderId));
  const { refetch } = story;
  const seenUpdate = useRef(updatedAt);
  useEffect(() => {
    if (seenUpdate.current === updatedAt) return;
    seenUpdate.current = updatedAt;
    void refetch();
  }, [updatedAt, refetch]);
  const entries = story.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("auditLog.orderStory.title")}</CardTitle>
        <CardDescription>{t("auditLog.orderStory.description")}</CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" asChild>
            <Link href={auditLogObjectRoute("orders", orderId)}>
              <FileClock data-icon="inline-start" />
              {t("auditLog.orderStory.openInLog")}
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {story.isPending ? (
          <div className="flex flex-col gap-3" aria-busy>
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : story.isError ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{t("auditLog.orderStory.loadError")}</AlertDescription>
            <AlertAction>
              <Button size="sm" variant="outline" onClick={() => story.refetch()}>
                {t("common.qaytaUrinish")}
              </Button>
            </AlertAction>
          </Alert>
        ) : entries.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <HistoryIcon className="size-4" />
            {t("auditLog.orderStory.empty")}
          </p>
        ) : (
          <AuditEntryList entries={entries} context={{ kind: "order", orderId }} />
        )}
        {story.hasNextPage ? (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            disabled={story.isFetchingNextPage}
            onClick={() => story.fetchNextPage()}
          >
            {story.isFetchingNextPage ? <Spinner data-icon="inline-start" /> : null}
            {t("auditLog.orderStory.showOlder")}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
