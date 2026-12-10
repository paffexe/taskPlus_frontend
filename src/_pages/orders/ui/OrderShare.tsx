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
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

type OrderShareProps = { order: OrderCard; permissions: readonly string[] };

/** "Menejer ulushi" on the overview: the share the order's next payment would use. */
export function OrderShareCard({ order, permissions }: OrderShareProps) {
  const t = useTranslations();
  const access = orderAccess(order, permissions);
  const query = useQuery({ ...shareQueries.order(order.id), enabled: access.canReadShare });
  const [editing, setEditing] = useState(false);
  if (!access.canReadShare) return null;

  const share = query.data;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle>{t("orders.orderShareCard.menejerUlushi")}</CardTitle>
        {share && access.canSetShare ? (
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <PencilIcon data-icon="inline-start" />
            {t("common.ozgartirish")}
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="text-sm">
        {share ? (
          <ShareSummary share={share} />
        ) : query.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-muted-foreground">{t("orders.orderShareCard.ulushniYuklabBolmadi")}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
            >
              {t("common.qaytaUrinish")}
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

function ShareSummary({ share }: { share: OrderShare }) {
  const t = useTranslations();
  const { main, detail } = shareText(t, share.override ?? share.managerSetting);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-base font-medium tabular-nums">
        {main}
      </span>
      {detail ? <span>{detail}</span> : null}
      <span className="text-muted-foreground">
        {share.override
          ? t("orders.shareSummary.faqatShuBuyurtmaUchun", { value: shareLine(t, share.managerSetting) })
          : t("orders.shareSummary.odatdagiUlushi", { fullName: share.manager.fullName })}
      </span>
    </div>
  );
}

/** The share's currency isn't the order's, so payments can't be approved until it is set. */
export function OrderShareNotice({ order, permissions }: OrderShareProps) {
  const t = useTranslations();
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
          <AlertTitle>{t("orders.orderShareNotice.menejerUlushiBoshqaValyutada")}</AlertTitle>
          <AlertDescription>
            {t("orders.orderShareNotice.tolovlarTasdiqlanishiUchunBu", { value: warningText(t, warning, order) })}
          </AlertDescription>
          {access.canSetShare ? (
            <AlertAction>
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                {t("orders.orderShareNotice.ulushniBelgilash")}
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

function warningText(t: Translator, warning: ShareWarning, order: OrderCard): string {
  const whose =
    warning.source === "ORDER"
      ? t("orders.orderShare.buBuyurtmaUchunBelgilangan")
      : t("orders.orderShare.odatdagiUlushi", { fullName: warning.manager.fullName });
  const amount =
    warning.fixedAmount && warning.currency
      ? formatMoney(warning.fixedAmount, warning.currency)
      : t("orders.orderShare.boshqaValyutada");
  return order.currency
    ? t("orders.orderShare.buyurtmaEsaDa", { whose, amount, currency: order.currency })
    : t("orders.orderShare.buyurtmaEsaBoshqaValyutada", { whose, amount });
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
  const t = useTranslations();
  const setShare = useSetOrderShare(order.id);
  const usual = share.managerSetting;
  const usualUnusable =
    usual.kind === "FIXED" && !!order.currency && usual.currency !== order.currency;

  return (
    <ShareDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("orders.orderShareDialog.buBuyurtmadagiUlush")}
      description={`${order.moduleName}, ${share.manager.fullName}`}
      // An amount in the wrong currency must not be saved as the same number in the right one.
      setting={share.shareWarning ? EMPTY_FIXED : share.override}
      order={{
        currency: order.currency ?? null,
        agreedAmount: order.agreedAmount ?? null,
        usual: usualUnusable ? t("orders.orderShareDialog.valyutaMosEmas", { value: shareLine(t, usual) }) : shareLine(t, usual),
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
