"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, GitPullRequestArrow, PlusIcon, ShieldX } from "lucide-react";
import {
  OPEN_REQUEST_STATUSES,
  RequestsCompactTable,
  requestQueries,
} from "@/entities/change-request";
import { ApiError, useSession, ERROR_KEYS } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { changeRequestsRoute } from "@/shared/config";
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

/**
 * "Oʻzgartirish soʻrovlari" tab (/projects/[id]/requests): what the client asked to change in
 * this project, newest first.
 */
export function ProjectRequests() {
  const t = useTranslations();
  const project = useCurrentProject();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  const [view, setView] = useState<View>("all");
  const canRead = hasScopedPermission(permissions, "change_requests.read");
  const canCreate =
    hasPermission(permissions, "change_requests.create") &&
    !project.archivedAt &&
    !project.client.archivedAt;

  const requests = useQuery({
    ...requestQueries.list({
      projectId: project.id,
      statuses: view === "open" ? OPEN_REQUEST_STATUSES : [],
      archived: "false",
      sort: "receivedOn",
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
          <EmptyDescription>{t("projects.projectRequests.ozgartirishSorovlariniKorishUchun")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const listHref = changeRequestsRoute({ projectId: project.id, allStatuses: view === "all" });
  const createButton = canCreate ? (
    <Button asChild>
      <Link href={changeRequestsRoute({ projectId: project.id, create: true })}>
        <PlusIcon data-icon="inline-start" />
        {t("common.yangiSorov")}
      </Link>
    </Button>
  ) : null;
  const total = requests.data?.total ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={view} onValueChange={(value) => setView(value as View)}>
          <TabsList>
            <TabsTrigger value="all">{t("common.hammasi")}</TabsTrigger>
            <TabsTrigger value="open">{t("common.ochiqlari")}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            <Link href={listHref}>{t("projects.projectRequests.royxatdaOchish")}</Link>
          </Button>
          {createButton}
        </div>
      </div>

      {requests.isPending ? (
        <div className="flex flex-col gap-2 rounded-lg border p-4" aria-busy>
          {Array.from({ length: 4 }, (_, row) => (
            <Skeleton key={row} className="h-9 w-full" />
          ))}
        </div>
      ) : requests.isError ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("projects.projectRequests.sorovlarniYuklabBolmadi")}</AlertTitle>
          <AlertDescription>
            {requests.error instanceof ApiError ? t(ERROR_KEYS.server) : t(ERROR_KEYS.network)}
          </AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={() => requests.refetch()}>
              {t("common.qaytaUrinish")}
            </Button>
          </AlertAction>
        </Alert>
      ) : requests.data.items.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <GitPullRequestArrow />
            </EmptyMedia>
            <EmptyTitle>{view === "open" ? t("projects.projectRequests.ochiqSorovYoq") : t("projects.projectRequests.sorovlarYoq")}</EmptyTitle>
            <EmptyDescription>
              {view === "open"
                ? t("projects.projectRequests.buLoyihadaHozirBajarilishi")
                : t("projects.projectRequests.mijozBuLoyihadaHali")}
            </EmptyDescription>
          </EmptyHeader>
          {createButton ? <EmptyContent>{createButton}</EmptyContent> : null}
        </Empty>
      ) : (
        <>
          <RequestsCompactTable requests={requests.data.items} />
          {total > requests.data.items.length ? (
            <p className="text-sm text-muted-foreground">
              {t("projects.projectRequests.oxirgiTasiKorsatildiJami", { length: requests.data.items.length, total })}{" "}<Link
                href={listHref}
                className="font-medium text-foreground underline underline-offset-4"
              >
                {t("projects.projectRequests.hammasiniRoyxatdaKorish")}
              </Link>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
