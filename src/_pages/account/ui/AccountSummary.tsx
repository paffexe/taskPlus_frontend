import type { ReactNode } from "react";
import type { CurrentUserDto } from "@/shared/api";
import { formatDate } from "@/shared/lib/format-date";
import { getInitials } from "@/shared/lib/get-initials";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { formatPhone } from "../lib/format-phone";
import { roleLabels, statusLabels } from "../model/account-labels";

const EMPTY = "—";

/** Read-only employee card (TZ §3.1). */
export function AccountSummary({ user }: { user: CurrentUserDto }) {
  return (
    <Card>
      <CardHeader className="flex flex-col items-center gap-3 text-center">
        <Avatar className="size-20">
          <AvatarFallback className="text-2xl">{getInitials(user.fullName)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <div className="text-lg font-semibold">{user.fullName}</div>
          <div className="text-sm text-muted-foreground">{user.position ?? EMPTY}</div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Badge variant="secondary">{roleLabels[user.role]}</Badge>
          <Badge variant={user.status === "active" ? "outline" : "destructive"}>
            {statusLabels[user.status]}
          </Badge>
        </div>
      </CardHeader>
      <Separator />
      <CardContent>
        <dl className="flex flex-col gap-3 text-sm">
          <DetailRow label="Login">{user.login}</DetailRow>
          <DetailRow label="Telefon">{formatPhone(user.phone)}</DetailRow>
          <DetailRow label="Telegram">
            {user.telegramUsername ? (
              `@${user.telegramUsername}`
            ) : (
              <Badge variant="outline">Ulanmagan</Badge>
            )}
          </DetailRow>
          <DetailRow label="Boʻlim">{user.department ?? EMPTY}</DetailRow>
          <DetailRow label="Lavozim">{user.position ?? EMPTY}</DetailRow>
          <DetailRow label="Ishga kirgan sana">
            {user.hiredAt ? formatDate(user.hiredAt) : EMPTY}
          </DetailRow>
        </dl>
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">
          Rol, boʻlim va lavozimni faqat administrator oʻzgartira oladi.
        </p>
      </CardFooter>
    </Card>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{children}</dd>
    </div>
  );
}
