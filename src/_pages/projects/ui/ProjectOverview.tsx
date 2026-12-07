"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ManagerName } from "@/entities/manager";
import { clientRoute, projectsRoute } from "@/shared/config";
import { formatDate } from "@/shared/lib/format-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { useCurrentProject } from "../model/project-context";

/** "Umumiy" tab (/projects/[id]): the description and the project's details. */
export function ProjectOverview() {
  const project = useCurrentProject();

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Tavsif</CardTitle>
            <CardDescription>Loyiha nima va kim uchun</CardDescription>
          </CardHeader>
          <CardContent>
            {project.description ? (
              <p className="text-sm whitespace-pre-line">{project.description}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Tavsif yozilmagan.</p>
            )}
          </CardContent>
        </Card>
        <p className="rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
          Toʻlovlar moduli qoʻshilgach, bu yerda loyihaning toʻlovlari qisqacha koʻrinadi.
          Buyurtmalar — «Buyurtmalar» boʻlimida.
        </p>
      </div>

      <Card className="lg:sticky lg:top-6">
        <CardHeader>
          <CardTitle>Maʼlumotlar</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col gap-3 text-sm">
            <DetailRow label="Mijoz">
              <Link
                href={clientRoute(project.client.id)}
                className="underline-offset-4 hover:underline"
              >
                {project.client.name}
              </Link>
            </DetailRow>
            {project.client.parent ? (
              <DetailRow label="Bosh kompaniya">
                <Link
                  href={clientRoute(project.client.parent.id)}
                  className="underline-offset-4 hover:underline"
                >
                  {project.client.parent.name}
                </Link>
              </DetailRow>
            ) : null}
            <DetailRow label="Masʼul menejer">
              <Link
                href={projectsRoute({ managerId: project.manager.id })}
                className="underline decoration-transparent underline-offset-4 hover:decoration-current"
              >
                <ManagerName manager={project.manager} className="justify-end" />
              </Link>
            </DetailRow>
            <DetailRow label="Holat">{project.status.name}</DetailRow>
            <DetailRow label="Qoʻshilgan">{formatDate(project.createdAt)}</DetailRow>
            <DetailRow label="Oʻzgartirilgan">{formatDate(project.updatedAt)}</DetailRow>
            {project.archivedAt ? (
              <DetailRow label="Arxivlangan">{formatDate(project.archivedAt)}</DetailRow>
            ) : null}
          </dl>
          {project.manager.active ? null : (
            <p className="mt-3 text-xs text-muted-foreground">
              Masʼul menejer endi ishlamaydi. Loyihaga yangi menejer tayinlang.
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
