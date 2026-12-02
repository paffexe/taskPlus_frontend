"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArchiveIcon, ArrowLeftIcon, CircleAlert, ShieldX, UserX } from "lucide-react";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { routes } from "@/shared/config";
import { formatDate } from "@/shared/lib/format-date";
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
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { usersQueries, type UserCardDto } from "../api/users";
import { EmployeeAccessCard } from "./EmployeeAccessCard";
import { EmployeeLoginCard } from "./EmployeeLoginCard";
import { EmployeeProfileCard } from "./EmployeeProfileCard";
import { EmployeeStatusCard } from "./EmployeeStatusCard";
import { EmployeeSummary } from "./EmployeeSummary";

/** "42" → 42; anything that is not a positive integer → null (the backend would say 400). */
function parseId(value: string | string[] | undefined): number | null {
  const id = Number(value);
  return typeof value === "string" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function EmployeeCard() {
  const params = useParams<{ id: string }>();
  const id = parseId(params.id);
  const { user } = useSession();
  const card = useQuery({ ...usersQueries.detail(id ?? 0), enabled: id !== null });

  if (id === null) return <NotFound />;
  if (card.isPending) return <EmployeeCardSkeleton />;
  if (card.isError) {
    const status = card.error instanceof ApiError ? card.error.status : null;
    if (status === 404 || status === 400) return <NotFound />;
    if (status === 403) return <NoAccess />;
    return (
      <CardLayoutHeader title="Xodim">
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Xodim maʼlumotlarini yuklab boʻlmadi</AlertTitle>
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
      </CardLayoutHeader>
    );
  }

  const employee = card.data;
  const permissions = user?.permissions ?? [];
  const isSelf = user?.id === employee.id;

  return (
    <CardLayoutHeader title={employee.fullName} description={describeJob(employee)}>
      {employee.archivedAt ? (
        <Alert>
          <ArchiveIcon />
          <AlertTitle>Xodim arxivda</AlertTitle>
          <AlertDescription>
            {formatDate(employee.archivedAt)} da arxivlangan. Roʻyxatlarda koʻrinmaydi va tizimga
            kira olmaydi. Maʼlumotlarini oʻzgartirish uchun avval arxivdan tiklang.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6">
          <EmployeeSummary employee={employee} isSelf={isSelf} />
        </div>
        <div className="flex flex-col gap-6">
          <EmployeeProfileCard
            key={employee.id}
            employee={employee}
            canEdit={hasPermission(permissions, "users.update") && !employee.archivedAt}
          />
          {user ? <EmployeeAccessCard employee={employee} currentUser={user} /> : null}
          {user ? <EmployeeLoginCard employee={employee} currentUser={user} /> : null}
          <EmployeeStatusCard employee={employee} permissions={permissions} isSelf={isSelf} />
        </div>
      </div>
    </CardLayoutHeader>
  );
}

function describeJob(employee: UserCardDto): string {
  return (
    [employee.position, employee.department].filter(Boolean).join(" · ") ||
    "Lavozim va boʻlim koʻrsatilmagan"
  );
}

/** Back link + page title around the card content. */
function CardLayoutHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" className="-ml-2 self-start" asChild>
          <Link href={routes.employees}>
            <ArrowLeftIcon data-icon="inline-start" />
            Xodimlar
          </Link>
        </Button>
        <PageHeader title={title} description={description} />
      </div>
      {children}
    </div>
  );
}

function NotFound() {
  return (
    <CardLayoutHeader title="Xodim">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UserX />
          </EmptyMedia>
          <EmptyTitle>Xodim topilmadi</EmptyTitle>
          <EmptyDescription>
            Havola notoʻgʻri yoki xodim butunlay oʻchirilgan.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" size="sm" asChild>
            <Link href={routes.employees}>Xodimlar roʻyxatiga</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </CardLayoutHeader>
  );
}

function NoAccess() {
  return (
    <CardLayoutHeader title="Xodim">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
          <EmptyDescription>Xodimlar maʼlumotlarini koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </CardLayoutHeader>
  );
}

export function EmployeeCardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Skeleton className="h-96 rounded-xl" />
        <div className="flex flex-col gap-6">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
