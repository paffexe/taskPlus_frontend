"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ManagerName } from "@/entities/manager";
import { clientRoute, projectsRoute } from "@/shared/config";
import { formatDate } from "@/shared/lib/format-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { useCurrentProject } from "../model/project-context";
import { useTranslations } from "next-intl";

/** "Umumiy" tab (/projects/[id]): the description and the project's details. */
export function ProjectOverview() {
  const t = useTranslations();
  const project = useCurrentProject();

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("common.tavsif")}</CardTitle>
            <CardDescription>{t("projects.projectOverview.loyihaNimaVaKim")}</CardDescription>
          </CardHeader>
          <CardContent>
            {project.description ? (
              <p className="text-sm whitespace-pre-line">{project.description}</p>
            ) : (
              <p className="text-sm text-muted-foreground">{t("projects.projectOverview.tavsifYozilmagan")}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="lg:sticky lg:top-6">
        <CardHeader>
          <CardTitle>{t("common.malumotlar")}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col gap-3 text-sm">
            <DetailRow label={t("common.mijoz")}>
              <Link
                href={clientRoute(project.client.id)}
                className="underline-offset-4 hover:underline"
              >
                {project.client.name}
              </Link>
            </DetailRow>
            {project.client.parent ? (
              <DetailRow label={t("common.boshKompaniya")}>
                <Link
                  href={clientRoute(project.client.parent.id)}
                  className="underline-offset-4 hover:underline"
                >
                  {project.client.parent.name}
                </Link>
              </DetailRow>
            ) : null}
            <DetailRow label={t("common.masulMenejer")}>
              <Link
                href={projectsRoute({ managerId: project.manager.id })}
                className="underline decoration-transparent underline-offset-4 hover:decoration-current"
              >
                <ManagerName manager={project.manager} className="justify-end" />
              </Link>
            </DetailRow>
            <DetailRow label={t("common.holat")}>{project.status.name}</DetailRow>
            <DetailRow label={t("common.qoshilgan")}>{formatDate(project.createdAt)}</DetailRow>
            <DetailRow label={t("common.ozgartirilgan")}>{formatDate(project.updatedAt)}</DetailRow>
            {project.archivedAt ? (
              <DetailRow label={t("common.arxivlangan")}>{formatDate(project.archivedAt)}</DetailRow>
            ) : null}
          </dl>
          {project.manager.active ? null : (
            <p className="mt-3 text-xs text-muted-foreground">
              {t("projects.projectOverview.masulMenejerEndiIshlamaydi")}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}
