import Link from "next/link";
import { KeyRoundIcon } from "lucide-react";
import type { AuthUserDto } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { routes, settingsLoginsRoute } from "@/shared/config";
import { Button } from "@/shared/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import type { UserCardDto } from "../api/users";
import { useTranslations } from "next-intl";

type EmployeeLoginCardProps = {
  employee: UserCardDto;
  currentUser: AuthUserDto;
};

/**
 * Whether the employee can sign in to the site. Logins are given and changed in
 * Settings → Saytga kirish; this card links there.
 */
export function EmployeeLoginCard({ employee, currentUser }: EmployeeLoginCardProps) {
  const t = useTranslations();
  const isSelf = currentUser.id === employee.id;
  const canManage =
    hasPermission(currentUser.permissions, "users.manage_credentials") &&
    hasPermission(currentUser.permissions, "users.read") &&
    !employee.archivedAt;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("common.saytgaKirish")}</CardTitle>
        <CardDescription>
          {employee.hasLogin ? (
            <>
              {t("employees.employeeLoginCard.login")}{" "}<code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                {employee.username}
              </code>
            </>
          ) : (
            t("employees.employeeLoginCard.loginYoqXodimSaytga")
          )}
        </CardDescription>
        {isSelf || canManage ? (
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              {isSelf ? (
                <Link href={routes.account}>{t("employees.employeeLoginCard.hisobimdaOzgartirish")}</Link>
              ) : (
                <Link href={settingsLoginsRoute(employee.username ?? employee.fullName)}>
                  <KeyRoundIcon data-icon="inline-start" />
                  {employee.hasLogin ? t("employees.employeeLoginCard.boshqarish") : t("common.loginBerish")}
                </Link>
              )}
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
    </Card>
  );
}
