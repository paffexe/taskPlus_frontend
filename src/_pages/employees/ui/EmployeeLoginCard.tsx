import Link from "next/link";
import { KeyRoundIcon } from "lucide-react";
import type { AuthUserDto } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { routes, settingsLoginsRoute } from "@/shared/config";
import { Button } from "@/shared/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import type { UserCardDto } from "../api/users";

type EmployeeLoginCardProps = {
  employee: UserCardDto;
  currentUser: AuthUserDto;
};

/**
 * Whether the employee can sign in to the site. Logins are given and changed in
 * Settings → Saytga kirish; this card links there.
 */
export function EmployeeLoginCard({ employee, currentUser }: EmployeeLoginCardProps) {
  const isSelf = currentUser.id === employee.id;
  const canManage =
    hasPermission(currentUser.permissions, "users.manage_credentials") &&
    hasPermission(currentUser.permissions, "users.read") &&
    !employee.archivedAt;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Saytga kirish</CardTitle>
        <CardDescription>
          {employee.hasLogin ? (
            <>
              Login:{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                {employee.username}
              </code>
            </>
          ) : (
            "Login yoʻq: xodim saytga kira olmaydi."
          )}
        </CardDescription>
        {isSelf || canManage ? (
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              {isSelf ? (
                <Link href={routes.account}>Hisobimda oʻzgartirish</Link>
              ) : (
                <Link href={settingsLoginsRoute(employee.username ?? employee.fullName)}>
                  <KeyRoundIcon data-icon="inline-start" />
                  {employee.hasLogin ? "Boshqarish" : "Login berish"}
                </Link>
              )}
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
    </Card>
  );
}
