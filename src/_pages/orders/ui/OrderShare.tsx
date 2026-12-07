"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PencilIcon, TriangleAlertIcon } from "lucide-react";
import type { OrderCard } from "@/entities/order";
import {
  ShareDialog,
  shareLine,
  shareQueries,
  shareText,
  toShareBody,
  type OrderShare,
  type ShareSetting,
  type ShareWarning,
} from "@/entities/share";
import { formatMoney } from "@/shared/lib/money";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { useSetOrderShare } from "../api/order-share";
import { orderAccess } from "../model/order-access";

type OrderShareProps = { order: OrderCard; permissions: readonly string[] };

/** "Menejer ulushi" on the overview: the share the order's next payment would use. */
export function OrderShareCard({ order, permissions }: OrderShareProps) {
  const access = orderAccess(order, permissions);
  const query = useQuery({ ...shareQueries.order(order.id), enabled: access.canReadShare });
  const [editing, setEditing] = useState(false);
  if (!access.canReadShare) return null;

  const share = query.data;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle>Menejer ulushi</CardTitle>
        {share && access.canSetShare ? (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <PencilIcon data-icon="inline-start" />
            Oʻzgartirish
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="text-sm">
        {share ? (
          <ShareSummary share={share} locked={access.locked} />
        ) : query.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-muted-foreground">Ulushni yuklab boʻlmadi.</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
            >
              Qayta urinish
            </Button>
          </div>
        ) : (
          <Skeleton className="h-10 w-56" aria-busy />
        )}
      </CardContent>
      {share && access.canSetShare ? (
        <OrderShareDialog order={order} share={share} open={editing} onOpenChange={setEditing} />
      ) : null}
    </Card>
  );
}

function ShareSummary({ share, locked }: { share: OrderShare; locked: boolean }) {
  const { main, detail } = shareText(share.override ?? share.managerSetting);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-base font-medium tabular-nums">
        {main}
      </span>
      {detail ? <span>{detail}</span> : null}
      <span className="text-muted-foreground">
        {share.override
          ? `Faqat shu buyurtma uchun. Menejerning odatdagi ulushi: ${shareLine(share.managerSetting)}.`
          : `${share.manager.fullName}: odatdagi ulushi.`}
        {locked ? " Buyurtma ochiq emas, ulush oʻzgarmaydi." : null}
      </span>
    </div>
  );
}

/** The share's currency isn't the order's, so payments can't be approved until it is set. */
export function OrderShareNotice({ order, permissions }: OrderShareProps) {
  const access = orderAccess(order, permissions);
  const query = useQuery({ ...shareQueries.order(order.id), enabled: access.canReadShare });
  const [editing, setEditing] = useState(false);
  const share = query.data;
  if (!access.canReadShare || access.archived || !share) return null;

  const warning = share.shareWarning;
  return (
    <>
      {warning ? (
        <Alert className="border-warning/40 *:[svg]:text-warning">
          <TriangleAlertIcon />
          <AlertTitle>Menejer ulushi boshqa valyutada</AlertTitle>
          <AlertDescription>
            {warningText(warning, order)}{" "}
            {access.locked
              ? "Buyurtma ochiq boʻlmaguncha uni oʻzgartirib boʻlmaydi."
              : "Toʻlovlar tasdiqlanishi uchun bu buyurtmaning ulushini belgilang."}
          </AlertDescription>
          {access.canSetShare ? (
            <AlertAction>
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                Ulushni belgilash
              </Button>
            </AlertAction>
          ) : null}
        </Alert>
      ) : null}
      {/* Outside the notice, which goes away once the share is saved. */}
      {access.canSetShare ? (
        <OrderShareDialog order={order} share={share} open={editing} onOpenChange={setEditing} />
      ) : null}
    </>
  );
}

function warningText(warning: ShareWarning, order: OrderCard): string {
  const whose =
    warning.source === "ORDER"
      ? "Bu buyurtma uchun belgilangan ulush"
      : `${warning.manager.fullName}: odatdagi ulushi`;
  const amount =
    warning.fixedAmount && warning.currency
      ? formatMoney(warning.fixedAmount, warning.currency)
      : "boshqa valyutada";
  return order.currency
    ? `${whose} ${amount}, buyurtma esa ${order.currency} da.`
    : `${whose} ${amount}, buyurtma esa boshqa valyutada.`;
}

/** What the form starts from when the share that applies can't be used: an empty amount. */
const EMPTY_FIXED: ShareSetting = {
  kind: "FIXED",
  percent: null,
  fixedAmount: null,
  currency: null,
  fixedMode: null,
};

function OrderShareDialog({
  order,
  share,
  open,
  onOpenChange,
}: {
  order: OrderCard;
  share: OrderShare;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const setShare = useSetOrderShare(order.id);
  const usual = share.managerSetting;
  const usualUnusable =
    usual.kind === "FIXED" && !!order.currency && usual.currency !== order.currency;

  return (
    <ShareDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Bu buyurtmadagi ulush"
      description={`${order.moduleName}, ${share.manager.fullName}`}
      // An amount in the wrong currency must not be saved as the same number in the right one.
      setting={share.shareWarning ? EMPTY_FIXED : share.override}
      order={{
        currency: order.currency ?? null,
        agreedAmount: order.agreedAmount ?? null,
        usual: usualUnusable ? `${shareLine(usual)} (valyuta mos emas)` : shareLine(usual),
      }}
      onSave={async (values) => {
        const { choice } = values;
        if (choice !== "OWN") {
          await setShare.mutateAsync(toShareBody({ ...values, choice }, { withCurrency: false }));
        } else if (share.override) {
          await setShare.mutateAsync(null);
        }
      }}
    />
  );
}
