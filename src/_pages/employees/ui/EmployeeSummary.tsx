import type { ReactNode } from "react";
import { ArchiveIcon } from "lucide-react";
import { getRoleLabel } from "@/shared/auth";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
import { getInitials } from "@/shared/lib/get-initials";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import type { UserCardDto } from "../api/users";

type EmployeeSummaryProps = {
  employee: UserCardDto;
  /** The signed-in user's own card. */
  isSelf: boolean;
};

/** Who the employee is at a glance: name, login, status, roles and record dates. */
export function EmployeeSummary({ employee, isSelf }: EmployeeSummaryProps) {
  const active = employee.status === "ACTIVE";

  return (
    <Card>
      <CardHeader className="flex flex-col items-center gap-3 text-center">
        <Avatar className="size-20">
          <AvatarFallback className="text-2xl">{getInitials(employee.fullName)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <div className="text-lg font-semibold">{employee.fullName}</div>
          <div className="text-sm text-muted-foreground">
            {employee.username ? `@${employee.username}` : "Saytga kirish yoʻq"}
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {employee.archivedAt ? (
            <Badge variant="secondary">
              <ArchiveIcon data-icon="inline-start" />
              Arxivda
            </Badge>
          ) : (
            <Badge variant="outline">
              <span
                aria-hidden
                className={cn("size-1.5 rounded-full", active ? "bg-success" : "bg-muted-foreground")}
              />
              {active ? "Faol" : "Nofaol"}
            </Badge>
          )}
          {employee.roles.map((role) => (
            <Badge key={role.id} variant="secondary">
              {getRoleLabel(role.key, role.name)}
            </Badge>
          ))}
        </div>
      </CardHeader>
      <Separator />
      <CardContent>
        <dl className="flex flex-col gap-3 text-sm">
          <DetailRow label="Xodim ID">{employee.id}</DetailRow>
          <DetailRow label="Rollar">
            {employee.roles.length ? `${employee.roles.length} ta` : "Yoʻq"}
          </DetailRow>
          <DetailRow label="Ruxsatlar">{employee.effectivePermissions.length} ta</DetailRow>
          <DetailRow label="Qoʻshilgan">{formatDate(employee.createdAt)}</DetailRow>
          <DetailRow label="Oʻzgartirilgan">{formatDate(employee.updatedAt)}</DetailRow>
          {employee.archivedAt ? (
            <DetailRow label="Arxivlangan">{formatDate(employee.archivedAt)}</DetailRow>
          ) : null}
        </dl>
      </CardContent>
      {isSelf ? (
        <CardFooter>
          <p className="text-xs text-muted-foreground">
            Bu sizning hisobingiz. Login va parolni “Mening hisobim” sahifasida oʻzgartirasiz.
          </p>
        </CardFooter>
      ) : null}
    </Card>
  );
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{children}</dd>
    </div>
  );
}
