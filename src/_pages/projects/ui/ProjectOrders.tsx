"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, ClipboardList, PlusIcon, ShieldX } from "lucide-react";
import { OPEN_ORDER_STATUSES, OrdersCompactTable, orderQueries } from "@/entities/order";
import { ApiError, useSession, ERROR_KEYS } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { ordersRoute } from "@/shared/config";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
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
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useCurrentProject } from "../model/project-context";
import { useTranslations } from "next-intl";

type View = "open" | "all";

/** How many rows the tab shows before sending people to the full list. */
const PAGE_SIZE = 20;

/** "Buyurtmalar" tab (/projects/[id]/orders): the project's orders, newest first. */
export function ProjectOrders() {
  const t = useTranslations();
  const project = useCurrentProject();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  const [view, setView] = useState<View>("open");
  const canRead = hasScopedPermission(permissions, "orders.read");
  // A new order needs its amount, so it needs to see amounts too.
  const canCreate =
    hasPermission(permissions, "orders.create") &&
    hasPermission(permissions, "orders.read_amounts") &&
    !project.archivedAt &&
    !project.client.archivedAt;

  const orders = useQuery({
    ...orderQueries.list({
      projectId: project.id,
      statuses: view === "open" ? OPEN_ORDER_STATUSES : [],
      archived: "false",
      sort: "createdAt",
      order: "desc",
      page: 1,
      pageSize: PAGE_SIZE,
    }),
    enabled: canRead,
  });

  if (!canRead) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
          <EmptyDescription>{t("projects.projectOrders.buyurtmalarniKorishUchunRuxsatingiz")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const createButton = canCreate ? (
    <Button asChild>
      <Link href={ordersRoute({ projectId: project.id, create: true })}>
        <PlusIcon data-icon="inline-start" />
        {t("common.yangiBuyurtma")}
      </Link>
    </Button>
  ) : null;
  const total = orders.data?.total ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={view} onValueChange={(value) => setView(value as View)}>
          <TabsList>
            <TabsTrigger value="open">{t("common.ochiqlari")}</TabsTrigger>
            <TabsTrigger value="all">{t("common.hammasi")}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            <Link href={ordersRoute({ projectId: project.id, allStatuses: view === "all" })}>
              {t("projects.projectOrders.royxatdaOchish")}
            </Link>
          </Button>
          {createButton}
        </div>
      </div>

      {orders.isPending ? (
        <div className="flex flex-col gap-2 rounded-lg border p-4" aria-busy>
          {Array.from({ length: 4 }, (_, row) => (
            <Skeleton key={row} className="h-9 w-full" />
          ))}
        </div>
      ) : orders.isError ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("projects.projectOrders.buyurtmalarniYuklabBolmadi")}</AlertTitle>
          <AlertDescription>
            {orders.error instanceof ApiError ? t(ERROR_KEYS.server) : t(ERROR_KEYS.network)}
          </AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={() => orders.refetch()}>
              {t("common.qaytaUrinish")}
            </Button>
          </AlertAction>
        </Alert>
      ) : orders.data.items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ClipboardList />
            </EmptyMedia>
            <EmptyTitle>{view === "open" ? t("projects.projectOrders.ochiqBuyurtmaYoq") : t("projects.projectOrders.buyurtmalarYoq")}</EmptyTitle>
            <EmptyDescription>
              {view === "open"
                ? t("projects.projectOrders.buLoyihadaHozirIshlanayotgan")
                : t("projects.projectOrders.buLoyihaBoyichaHali")}
            </EmptyDescription>
          </EmptyHeader>
          {createButton ? <EmptyContent>{createButton}</EmptyContent> : null}
        </Empty>
      ) : (
        <>
          <OrdersCompactTable orders={orders.data.items} />
          {total > orders.data.items.length ? (
            <p className="text-sm text-muted-foreground">
              {t("projects.projectOrders.oxirgiTasiKorsatildiJami", { length: orders.data.items.length, total })}{" "}<Link
                href={ordersRoute({ projectId: project.id, allStatuses: view === "all" })}
                className="font-medium text-foreground underline underline-offset-4"
              >
                {t("projects.projectOrders.hammasiniRoyxatdaKorish")}
              </Link>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
