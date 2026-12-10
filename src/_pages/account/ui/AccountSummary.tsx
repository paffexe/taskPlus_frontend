import type { ReactNode } from "react";
import type { AuthUserDto } from "@/shared/api";
import { getRoleLabel } from "@/shared/auth";
import { getInitials } from "@/shared/lib/get-initials";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { useTranslations } from "next-intl";

type AccountSummaryProps = {
  user: AuthUserDto;
  /** False when the name is edited only by an administrator. */
  canEditProfile: boolean;
};

/** Read-only card with what GET /auth/me returns (handoff §4). */
export function AccountSummary({ user, canEditProfile }: AccountSummaryProps) {
  const t = useTranslations();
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
              {getRoleLabel(t, role)}
            </Badge>
          ))}
        </div>
      </CardHeader>
      <Separator />
      <CardContent>
        <dl className="flex flex-col gap-3 text-sm">
          <DetailRow label={t("common.login")}>{user.username}</DetailRow>
          <DetailRow label={t("account.accountSummary.xodimId")}>{user.id}</DetailRow>
          <DetailRow label={t("common.ruxsatlar")}>{t("account.accountSummary.ta", { length: user.permissions.length })}</DetailRow>
        </dl>
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">
          {canEditProfile
            ? t("account.accountSummary.rolVaRuxsatlarniOzingizga")
            : t("account.accountSummary.ismRolVaRuxsatlarni")}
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
