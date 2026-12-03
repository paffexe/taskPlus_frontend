"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArchiveIcon, Building2, CircleAlert, ClockIcon, ShieldX } from "lucide-react";
import { ManagerHistoryCard } from "@/entities/manager";
import { ApiError, useSession } from "@/shared/api";
import { clientRoute, routes } from "@/shared/config";
import { formatDate } from "@/shared/lib/format-date";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { BackButton } from "@/shared/ui/back-button";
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
import { clientsQueries, type ClientCard as ClientCardDto } from "../api/clients";
import { ClientBranchesCard } from "./ClientBranchesCard";
import { ClientContactsCard } from "./ClientContactsCard";
import { ClientProjectsCard } from "./ClientProjectsCard";
import { ClientRestoreButton, ClientSummary } from "./ClientSummary";

/** "42" → 42; anything that is not a positive integer → null (the backend would say 400). */
function parseId(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function ClientCard() {
  const params = useParams<{ id: string }>();
  const id = parseId(params.id);
  const { user } = useSession();
  const card = useQuery({ ...clientsQueries.detail(id ?? 0), enabled: id !== null });

  if (id === null) return <NotFound />;
  if (card.isPending) return <ClientCardSkeleton />;
  if (card.isError) {
    const status = card.error instanceof ApiError ? card.error.status : null;
    if (status === 404 || status === 400) return <NotFound />;
    if (status === 403) return <NoAccess />;
    return (
      <CardLayout title="Mijoz">
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Mijoz maʼlumotlarini yuklab boʻlmadi</AlertTitle>
          <AlertDescription>
            {status
              ? "Serverda xatolik yuz berdi. Keyinroq qayta urinib koʻring."
              : "Server bilan bogʻlanib boʻlmadi. Internet aloqasini tekshiring."}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              variant="outline"
              onClick={() => card.refetch()}
              disabled={card.isFetching}
            >
              Qayta urinish
            </Button>
          </AlertAction>
        </Alert>
      </CardLayout>
    );
  }

  const client = card.data;
  const permissions = user?.permissions ?? [];

  return (
    <CardLayout title={client.name} description={<Kind client={client} />}>
      {client.archivedAt ? (
        <Alert>
          <ArchiveIcon />
          <AlertTitle>Mijoz arxivda</AlertTitle>
          <AlertDescription>
            {formatDate(client.archivedAt)} da arxivlangan. Oʻzgartirish uchun avval tiklang: u
            bilan birga arxivlangan kontaktlar ham qaytadi.
          </AlertDescription>
          <AlertAction>
            <ClientRestoreButton client={client} permissions={permissions} />
          </AlertAction>
        </Alert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6">
          <ClientSummary client={client} permissions={permissions} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <ClientContactsCard key={client.id} client={client} permissions={permissions} />
          <ClientProjectsCard client={client} permissions={permissions} />
          {client.parent ? null : <ClientBranchesCard client={client} permissions={permissions} />}
          <ManagerHistoryCard
            queryKey={clientsQueries.detail(client.id).queryKey}
            path={`/clients/${client.id}`}
          />
          <p className="flex items-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
            <ClockIcon className="size-4 shrink-0" />
            Buyurtmalar, qarz va “yangi / qaytgan mijoz” belgisi buyurtmalar moduli bilan
            qoʻshiladi.
          </p>
        </div>
      </div>
    </CardLayout>
  );
}

/** "Bosh kompaniya", or "<company> filiali" with a link to the company. */
function Kind({ client }: { client: ClientCardDto }) {
  if (!client.parent) return <>Bosh kompaniya</>;
  return (
    <>
      <Link
        href={clientRoute(client.parent.id)}
        className="text-foreground underline-offset-4 hover:underline"
      >
        {client.parent.name}
      </Link>{" "}
      filiali
    </>
  );
}

/** Back link + page title around the card content. */
function CardLayout({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackButton fallbackHref={routes.clients} />
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      {children}
    </div>
  );
}

function NotFound() {
  return (
    <CardLayout title="Mijoz">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Building2 />
          </EmptyMedia>
          <EmptyTitle>Mijoz topilmadi</EmptyTitle>
          <EmptyDescription>Havola notoʻgʻri yoki mijoz butunlay oʻchirilgan.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" size="sm" asChild>
            <Link href={routes.clients}>Mijozlar roʻyxatiga</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </CardLayout>
  );
}

function NoAccess() {
  return (
    <CardLayout title="Mijoz">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
          <EmptyDescription>
            Mijozlar maʼlumotlarini koʻrish uchun ruxsatingiz yoʻq.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </CardLayout>
  );
}

export function ClientCardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Skeleton className="h-96 rounded-xl" />
        <div className="flex flex-col gap-6">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
