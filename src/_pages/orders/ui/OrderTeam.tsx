"use client";

import { useState } from "react";
import { UsersIcon } from "lucide-react";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { getInitials } from "@/shared/lib/get-initials";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/empty";
import { orderAccess } from "../model/order-access";
import { useCurrentOrder } from "../model/order-context";
import { OrderTeamDialog } from "./OrderTeamDialog";
import { useTranslations } from "next-intl";

/** "Jamoa" tab (/orders/[id]/team): who works on the order and which part each one does. */
export function OrderTeam() {
  const t = useTranslations();
  const order = useCurrentOrder();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  const { canAssign } = orderAccess(order, permissions);
  const canManageParts = hasPermission(permissions, "orders.manage_parts");
  const [editing, setEditing] = useState(false);

  const editButton = canAssign ? (
    <Button variant={order.team.length === 0 ? "default" : "outline"} onClick={() => setEditing(true)}>
      <UsersIcon data-icon="inline-start" />
      {order.team.length === 0 ? t("orders.orderTeam.jamoaTuzish") : t("orders.orderTeam.jamoaniTahrirlash")}
    </Button>
  ) : null;

  return (
    <div className="max-w-3xl">
      {order.team.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersIcon />
            </EmptyMedia>
            <EmptyTitle>{t("orders.orderTeam.jamoaYoq")}</EmptyTitle>
            <EmptyDescription>
              {t("orders.orderTeam.buyurtmaUstidaKimIshlashini")}
            </EmptyDescription>
          </EmptyHeader>
          {editButton ? <EmptyContent>{editButton}</EmptyContent> : null}
        </Empty>
      ) : (
        <Card className="gap-0 pb-0">
          <CardHeader className="flex flex-row items-start justify-between gap-3 pb-4">
            <div className="flex flex-col gap-1.5">
              <CardTitle>{t("common.jamoa")}</CardTitle>
              <CardDescription>{t("orders.orderTeam.kimIshlayaptiVaQaysi")}</CardDescription>
            </div>
            {editButton}
          </CardHeader>
          <ul className="divide-y border-t">
            {order.team.map((member) => (
              <li key={member.user.id} className="flex flex-wrap items-center gap-3 px-6 py-3">
                <span
                  aria-hidden
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium"
                >
                  {getInitials(member.user.fullName)}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      "truncate font-medium",
                      !member.user.active && "text-muted-foreground line-through",
                    )}
                  >
                    {member.user.fullName}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {t("orders.orderTeam.danBeri", { assignedAt: formatDate(member.assignedAt) })}{member.user.active ? "" : t("orders.orderTeam.ishdanKetgan")}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {member.parts.map((part) => (
                    <Badge key={part.id} variant="secondary">
                      {part.name}
                    </Badge>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {canAssign ? (
        <OrderTeamDialog
          order={order}
          open={editing}
          onOpenChange={setEditing}
          canManageParts={canManageParts}
        />
      ) : null}
    </div>
  );
}
