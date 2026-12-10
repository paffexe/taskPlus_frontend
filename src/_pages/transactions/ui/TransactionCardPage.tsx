"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CheckIcon,
  CircleAlert,
  PencilIcon,
  ShieldX,
  Trash2Icon,
  Undo2Icon,
  WalletIcon,
} from "lucide-react";
import {
  PaymentSplit,
  TransactionAmount,
  TransactionStatusBadge,
  cashFlow,
  hasSplit,
  paymentMethodLabels,
  paymentStageLabels,
  transactionAccess,
  transactionQueries,
  transactionTypeLabels,
  type TransactionCard,
} from "@/entities/transaction";
import {
  ApproveDialog,
  DeleteDraftDialog,
  ReverseDialog,
  TransactionFormDialog,
  useDraftAction,
} from "@/features/manage-transaction";
import { ApiError, useSession, ERROR_KEYS } from "@/shared/api";
import { hasPermission, hasScopedPermission } from "@/shared/auth";
import { clientRoute, employeeRoute, orderPaymentsRoute, routes, transactionRoute } from "@/shared/config";
import { formatDate, formatDateTime } from "@/shared/lib/format-date";
import { formatMoney, formatSignedMoney } from "@/shared/lib/money";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { BackButton } from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** One transaction: /transactions/[id]. */
export function TransactionCardPage() {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<CardSkeleton />}>
      <TransactionDetails />
    </Suspense>
  );
}

function TransactionDetails() {
  const t = useTranslations();
  const params = useParams<{ id: string }>();
  const id = /^[1-9]\d{0,9}$/.test(params.id) ? Number(params.id) : null;
  const { user } = useSession();
  const card = useQuery({ ...transactionQueries.detail(id ?? 0), enabled: id !== null });

  if (id === null) return <NotFound />;
  if (card.isPending) return <CardSkeleton />;
  if (card.isError) {
    const status = card.error instanceof ApiError ? card.error.status : null;
    // Own-scope users get 404 for what isn't theirs to see.
    if (status === 404 || status === 400) return <NotFound />;
    if (status === 403) {
      return (
        <Message
          icon={<ShieldX />}
          title={t("common.ruxsatYoq")}
          text={t("transactions.transactionDetails.tranzaksiyalarniKorishUchunRuxsatingiz")}
        />
      );
    }
    return (
      <PageFrame>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("transactions.transactionDetails.tranzaksiyaniYuklabBolmadi")}</AlertTitle>
          <AlertDescription>{status ? t(ERROR_KEYS.server) : t(ERROR_KEYS.network)}</AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              variant="outline"
              onClick={() => card.refetch()}
              disabled={card.isFetching}
            >
              {t("common.qaytaUrinish")}
            </Button>
          </AlertAction>
        </Alert>
      </PageFrame>
    );
  }

  const item = card.data;
  const permissions = user?.permissions ?? [];
  return (
    <PageFrame>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1>
            <TransactionAmount item={item} className="text-2xl font-semibold tracking-tight" />
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
            <span className="tabular-nums">
              {transactionTypeLabels(t)[item.type]}, {formatDateTime(item.paidAt)}
            </span>
            <TransactionStatusBadge item={item} />
          </div>
        </div>
        <Actions item={item} permissions={permissions} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Card>
          <CardHeader>
            <CardTitle>{t("common.malumotlar")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Details item={item} permissions={permissions} />
          </CardContent>
        </Card>
        <div className="flex flex-col gap-6">
          {hasSplit(item) ? (
            <Card>
              <CardHeader>
                <CardTitle>{item.status === "DRAFT" ? t("transactions.transactionDetails.qandayBolinadi") : t("transactions.transactionDetails.taqsimlangan")}</CardTitle>
              </CardHeader>
              <CardContent>
                <PaymentSplit
                  split={item}
                  currency={item.currency}
                  orderId={item.order?.id ?? null}
                />
              </CardContent>
            </Card>
          ) : null}
          {item.reversals.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{t("transactions.transactionDetails.qaytarilgan")}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1.5 text-sm">
                {item.reversals.map((reversal) => (
                  <div key={reversal.id} className="flex items-baseline justify-between gap-4">
                    <Link
                      href={transactionRoute(reversal.id)}
                      className="tabular-nums underline underline-offset-4"
                    >
                      {formatDate(reversal.paidAt)}
                    </Link>
                    <span className="whitespace-nowrap tabular-nums">
                      {formatSignedMoney(
                        cashFlow({ type: "REVERSAL", amount: reversal.amount, reversed: item }),
                        item.currency,
                      )}
                    </span>
                  </div>
                ))}
                {item.leftToReverse !== null ? (
                  <div className="mt-1 flex items-baseline justify-between gap-4 border-t pt-2.5">
                    <span className="text-muted-foreground">{t("transactions.transactionDetails.qaytarishMumkin")}</span>
                    <span className="font-medium whitespace-nowrap tabular-nums">
                      {formatMoney(item.leftToReverse, item.currency)}
                    </span>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </PageFrame>
  );
}

/** Edit, approve, archive a draft; reverse an approved one. */
function Actions({ item, permissions }: { item: TransactionCard; permissions: readonly string[] }) {
  const t = useTranslations();
  const router = useRouter();
  const access = transactionAccess(item, permissions);
  const { pending, run } = useDraftAction(item.id);
  const [dialog, setDialog] = useState<"edit" | "approve" | "reverse" | "delete" | null>(null);
  const dialogProps = (name: NonNullable<typeof dialog>) => ({
    open: dialog === name,
    onOpenChange: (open: boolean) => setDialog(open ? name : null),
  });
  const busy = pending !== null;
  const canReverse = access.canReverse && item.leftToReverse !== null && item.leftToReverse !== "0";

  return (
    <div className="flex flex-wrap gap-2">
      {access.canArchive ? (
        <Button variant="outline" disabled={busy} onClick={() => void run("archive")}>
          {pending === "archive" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <ArchiveIcon data-icon="inline-start" />
          )}
          {t("common.arxivlash")}
        </Button>
      ) : null}
      {access.canRestore ? (
        <Button variant="outline" disabled={busy} onClick={() => void run("restore")}>
          {pending === "restore" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <ArchiveRestoreIcon data-icon="inline-start" />
          )}
          {t("common.tiklash")}
        </Button>
      ) : null}
      {access.canDelete ? (
        <>
          <Button variant="destructive" disabled={busy} onClick={() => setDialog("delete")}>
            {pending === "delete" ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Trash2Icon data-icon="inline-start" />
            )}
            {t("common.butunlayOchirish")}
          </Button>
          <DeleteDraftDialog
            {...dialogProps("delete")}
            onConfirm={async () => {
              if (await run("delete")) router.replace(routes.transactions);
            }}
          />
        </>
      ) : null}
      {access.canEdit && item.type !== "REVERSAL" ? (
        <>
          <Button variant="outline" disabled={busy} onClick={() => setDialog("edit")}>
            <PencilIcon data-icon="inline-start" />
            {t("common.tahrirlash")}
          </Button>
          <TransactionFormDialog type={item.type} transaction={item} {...dialogProps("edit")} />
        </>
      ) : null}
      {access.canApprove ? (
        <>
          <Button disabled={busy} onClick={() => setDialog("approve")}>
            <CheckIcon data-icon="inline-start" />
            {t("common.tasdiqlash")}
          </Button>
          <ApproveDialog transaction={item} {...dialogProps("approve")} />
        </>
      ) : null}
      {canReverse ? (
        <>
          <Button variant="outline" onClick={() => setDialog("reverse")}>
            <Undo2Icon data-icon="inline-start" />
            {t("common.qaytarish")}
          </Button>
          <ReverseDialog transaction={item} {...dialogProps("reverse")} />
        </>
      ) : null}
    </div>
  );
}

function Details({ item, permissions }: { item: TransactionCard; permissions: readonly string[] }) {
  const t = useTranslations();
  const canOpenEmployees = hasPermission(permissions, "users.read");
  const canOpenOrders = hasScopedPermission(permissions, "orders.read");
  const canOpenClients = hasPermission(permissions, "clients.read");
  return (
    <dl className="flex flex-col gap-3 text-sm">
      {item.reversed ? (
        <Row label={t("transactions.details.nimaQaytarilgan")}>
          <TextLink href={transactionRoute(item.reversed.id)}>
            {transactionTypeLabels(t)[item.reversed.type]} {item.reversed.id}
          </TextLink>
        </Row>
      ) : null}
      {item.reason ? <Row label={t("common.sabab")}>{item.reason}</Row> : null}
      {item.description ? <Row label={t("transactions.details.nimaUchun")}>{item.description}</Row> : null}
      {item.user ? (
        <Row label={t("transactions.details.kimga")}>
          <TextLink href={canOpenEmployees ? employeeRoute(item.user.id) : null}>
            {item.user.fullName}
          </TextLink>
        </Row>
      ) : null}
      {item.order ? (
        <>
          <Row label={t("common.buyurtma")}>
            <TextLink href={canOpenOrders ? orderPaymentsRoute(item.order.id) : null}>
              {item.order.moduleName}
            </TextLink>
          </Row>
          <Row label={t("common.mijoz")}>
            <TextLink href={canOpenClients ? clientRoute(item.order.client.id) : null}>
              {item.order.client.name}
            </TextLink>
          </Row>
        </>
      ) : null}
      {item.method ? <Row label={t("transactions.details.tolovUsuli")}>{paymentMethodLabels(t)[item.method]}</Row> : null}
      {item.stage ? <Row label={t("transactions.details.nechanchiTolov")}>{paymentStageLabels(t)[item.stage]}</Row> : null}
      {item.payerName ? <Row label={t("transactions.details.kimToladi")}>{item.payerName}</Row> : null}
      {item.receivedBy ? <Row label={t("transactions.details.pulniKimOldi")}>{item.receivedBy.fullName}</Row> : null}
      {item.receiptRef ? <Row label={t("transactions.details.chekRaqami")}>{item.receiptRef}</Row> : null}
      {item.note ? <Row label={t("common.izoh")}>{item.note}</Row> : null}
      <Row label={t("transactions.details.kiritdi")}>
        {withDate(t, item.createdBy?.fullName ?? null, item.createdAt)}
      </Row>
      {item.approvedAt ? (
        <Row label={t("transactions.details.tasdiqladi")}>{withDate(t, item.approvedBy?.fullName ?? null, item.approvedAt)}</Row>
      ) : null}
      <Row label={t("common.id")}>{item.id}</Row>
    </dl>
  );
}

/** "Abdulaziz, 21.11.2026 14:25"; a deleted user's name is gone. */
function withDate(t: Translator, name: string | null, date: string): string {
  return `${name ?? t("transactions.transactionCardPage.ochirilganXodim")}, ${formatDateTime(date)}`;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-6">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words whitespace-pre-line tabular-nums">
        {children}
      </dd>
    </div>
  );
}

function TextLink({ href, children }: { href: string | null; children: ReactNode }) {
  return href ? (
    <Link href={href} className="underline underline-offset-4">
      {children}
    </Link>
  ) : (
    children
  );
}

function PageFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <BackButton fallbackHref={routes.transactions} className="-mb-3" />
      {children}
    </div>
  );
}

function NotFound() {
  const t = useTranslations();
  return (
    <Message
      icon={<WalletIcon />}
      title={t("transactions.notFound.tranzaksiyaTopilmadi")}
      text={t("transactions.notFound.havolaNotogriQoralamaButunlay")}
    />
  );
}

function Message({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <PageFrame>
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">{icon}</EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{text}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </PageFrame>
  );
}

function CardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy>
      <Skeleton className="h-7 w-24" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    </div>
  );
}
