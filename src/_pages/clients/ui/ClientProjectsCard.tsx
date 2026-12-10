"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ChevronRightIcon, FolderKanbanIcon, PlusIcon } from "lucide-react";
import { ManagerName } from "@/entities/manager";
import { projectQueries } from "@/entities/project";
import { hasPermission } from "@/shared/auth";
import { projectRoute, projectsRoute } from "@/shared/config";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import type { ClientCard } from "../api/clients";
import { useTranslations } from "next-intl";

/** Projects shown on the card; the rest are on the projects page. */
const SHOWN = 10;

type ClientProjectsCardProps = { client: ClientCard; permissions: readonly string[] };

/** The company's own projects (not its branches'): GET /projects?clientId= (handoff §8). */
export function ClientProjectsCard({ client, permissions }: ClientProjectsCardProps) {
  const t = useTranslations();
  const archived = !!client.archivedAt;
  const canRead = hasPermission(permissions, "projects.read");
  const projects = useQuery({
    ...projectQueries.list({
      clientId: client.id,
      // An archived client's projects count as archived.
      archived: archived ? "true" : "false",
      sort: "id",
      order: "asc",
      page: 1,
      pageSize: SHOWN,
    }),
    enabled: canRead,
  });
  if (!canRead) return null;
  const canAdd = hasPermission(permissions, "projects.create") && !archived;
  const data = projects.data;
  const hidden = data ? data.total - data.items.length : 0;

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>{t("common.loyihalar")}</CardTitle>
        <CardDescription>{t("clients.clientProjectsCard.mijozningDasturlariVaTizimlari")}</CardDescription>
        {canAdd ? (
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              <Link href={projectsRoute({ clientId: client.id, create: true })}>
                <PlusIcon data-icon="inline-start" />
                {t("clients.clientProjectsCard.loyihaQoshish")}
              </Link>
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>

      {projects.isPending ? (
        <div className="flex flex-col gap-2 border-t p-4" aria-busy>
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : projects.isError ? (
        <p className="border-t px-4 py-8 text-center text-sm text-muted-foreground">
          {t("clients.clientProjectsCard.loyihalarniYuklabBolmadi")}
        </p>
      ) : data && data.items.length === 0 ? (
        <p className="border-t px-4 py-8 text-center text-sm text-muted-foreground">
          {archived ? t("clients.clientProjectsCard.arxivdaLoyihaYoq") : t("clients.clientProjectsCard.haliLoyihaYoq")}
        </p>
      ) : (
        <ul className="border-t">
          {data?.items.map((project) => (
            <li key={project.id} className="border-b last:border-b-0">
              <Link
                href={projectRoute(project.id)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
              >
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
                >
                  <FolderKanbanIcon className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{project.name}</span>
                  <ManagerName
                    manager={project.manager}
                    className="text-xs text-muted-foreground"
                  />
                </span>
                <Badge variant="secondary">{project.status.name}</Badge>
                <ChevronRightIcon className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t px-4 py-3 text-sm text-muted-foreground">
        <Link
          href={projectsRoute({ clientId: client.id })}
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          {hidden > 0 ? t("clients.clientProjectsCard.barchaLoyihalarYanaTa", { hidden }) : t("clients.clientProjectsCard.loyihalarSahifasida")}
        </Link>
      </div>
    </Card>
  );
}
