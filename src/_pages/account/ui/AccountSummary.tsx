import type { ReactNode } from "react";
import type { AuthUserDto } from "@/shared/api";
import { getInitials } from "@/shared/lib/get-initials";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { getRoleLabel } from "../model/account-labels";

type AccountSummaryProps = {
  user: AuthUserDto;
  /** False when the name is edited only by an administrator. */
  canEditProfile: boolean;
};

/** Read-only card with what GET /auth/me returns (handoff §4). */
export function AccountSummary({ user, canEditProfile }: AccountSummaryProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col items-center gap-3 text-center">
        <Avatar className="size-20">
          <AvatarFallback className="text-2xl">{getInitials(user.fullName)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <div className="text-lg font-semibold">{user.fullName}</div>
          <div className="text-sm text-muted-foreground">@{user.username}</div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {user.roles.map((role) => (
            <Badge key={role} variant="secondary">
              {getRoleLabel(role)}
            </Badge>
          ))}
        </div>
      </CardHeader>
      <Separator />
      <CardContent>
        <dl className="flex flex-col gap-3 text-sm">
          <DetailRow label="Login">{user.username}</DetailRow>
          <DetailRow label="Xodim ID">{user.id}</DetailRow>
          <DetailRow label="Ruxsatlar">{user.permissions.length} ta</DetailRow>
        </dl>
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">
          {canEditProfile
            ? "Rol va ruxsatlarni oʻzingizga oʻzgartira olmaysiz."
            : "Ism, rol va ruxsatlarni administrator oʻzgartiradi."}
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
