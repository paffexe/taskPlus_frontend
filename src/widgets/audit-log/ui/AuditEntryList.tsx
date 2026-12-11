"use client";

import { useId, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRightIcon, ChevronDownIcon, HistoryIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  AuditActionBadge,
  auditEntityLabels,
  auditSourceLabels,
  type AuditEntity,
  type AuditLogView,
} from "@/entities/audit-log";
import { employeeQueries } from "@/entities/employee";
import { orderQueries } from "@/entities/order";
import {
  changeRequestRoute,
  clientRoute,
  employeeRoute,
  orderRoute,
  projectRoute,
  scheduledPaymentRoute,
  transactionRoute,
} from "@/shared/config";
import type { MessageKey, Translator } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { formatDateTime } from "@/shared/lib/format-date";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import {
  auditChanges,
  auditReason,
  displayIp,
  orderMove,
  splitChanges,
} from "../model/changes";
import { isWideChange, opensDrawer } from "../model/drawer";
import { rowClickToggles } from "../model/row-click";
import {
  auditFieldLabel,
  formatAuditValue,
  changeCurrencies,
  type FormatContext,
} from "../model/format";

/** Where the list is shown: the whole log, or one order's story (its Tarix tab). */
export type AuditListContext = { kind: "log" } | { kind: "order"; orderId: number };

type AuditEntryListProps = {
  entries: readonly AuditLogView[];
  context: AuditListContext;
  /** The log only: show one object's own history. */
  onShowObjectHistory?: (entity: AuditEntity, id: number) => void;
  className?: string;
};

/**
 * Audit rows, newest first, as a table: when, who, what, which object, what changed. Each row
 * is one line; a row with more to show opens a drawer under it with every field.
 */
export function AuditEntryList({
  entries,
  context,
  onShowObjectHistory,
  className,
}: AuditEntryListProps) {
  const t = useTranslations();
  const names = useNames(entries);
  return (
    <Table className={className}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>{t("auditEntry.columns.time")}</TableHead>
          <TableHead>{t("auditEntry.columns.actor")}</TableHead>
          <TableHead>{t("auditEntry.columns.action")}</TableHead>
          <TableHead>{t("auditEntry.columns.object")}</TableHead>
          <TableHead className="w-full">{t("auditEntry.columns.changes")}</TableHead>
          <TableHead className="w-0">
            <span className="sr-only">{t("auditEntry.details")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <AuditEntryRow
            key={entry.id}
            entry={entry}
            context={context}
            names={names}
            onShowObjectHistory={onShowObjectHistory}
          />
        ))}
      </TableBody>
    </Table>
  );
}

type Names = Pick<FormatContext, "employeeName" | "partName">;

/**
 * Employee and part names for the ids rows hold: active employees and every part, plus
 * whoever did something in these rows (they may have left since).
 */
function useNames(entries: readonly AuditLogView[]): Names {
  const employees = useQuery(employeeQueries.options());
  const parts = useQuery(orderQueries.parts("all"));
  return useMemo(() => {
    const people = new Map<number, string>();
    for (const entry of entries) if (entry.actor) people.set(entry.actor.id, entry.actor.fullName);
    for (const option of employees.data ?? []) people.set(option.id, option.fullName);
    const partNames = new Map((parts.data ?? []).map((part) => [part.id, part.name]));
    return { employeeName: (id) => people.get(id), partName: (id) => partNames.get(id) };
  }, [entries, employees.data, parts.data]);
}

const SESSION_REASONS: Record<string, MessageKey> = {
  logout: "auditEntry.sessionReasons.logout",
  logout_all: "auditEntry.sessionReasons.logoutAll",
  token_reuse: "auditEntry.sessionReasons.tokenReuse",
  unknown_user: "auditEntry.sessionReasons.unknownUser",
  wrong_password: "auditEntry.sessionReasons.wrongPassword",
  inactive_user: "auditEntry.sessionReasons.inactiveUser",
};

/** The page an object opens on, while it still exists. */
function objectHref(entity: AuditEntity, id: number): string | null {
  switch (entity) {
    case "orders":
    case "order_manager_shares":
      return orderRoute(id);
    case "transactions":
      return transactionRoute(id);
    case "clients":
      return clientRoute(id);
    case "projects":
      return projectRoute(id);
    case "change_requests":
      return changeRequestRoute(id);
    case "scheduled_payments":
      return scheduledPaymentRoute(id);
    case "users":
      return employeeRoute(id);
    default:
      return null;
  }
}

function AuditEntryRow({
  entry,
  context,
  names,
  onShowObjectHistory,
}: {
  entry: AuditLogView;
  context: AuditListContext;
  names: Names;
  onShowObjectHistory?: (entity: AuditEntity, id: number) => void;
}) {
  const t = useTranslations();
  const drawerId = useId();
  const changes = auditChanges(entry);
  const texts = changeTexts(entry, names, t);
  // The line shows the important fields; the drawer shows them all.
  const important = new Set(splitChanges(changes).shown.map((change) => change.field));
  const line = texts.filter((change) => important.has(change.field));
  const reason = reasonText(entry, t);
  const opens = opensDrawer({
    count: texts.length,
    hasReason: reason !== null,
    hasWide: texts.some((change) => change.wide),
  });
  const [open, setOpen] = useState(false);
  // A click anywhere on the row opens or closes it, not only on the chevron.
  const toggleFromRow = (event: MouseEvent<HTMLTableRowElement>) => {
    const target = event.target instanceof Element ? event.target : null;
    if (rowClickToggles(target, window.getSelection()?.toString() ?? "")) {
      setOpen((wasOpen) => !wasOpen);
    }
  };
  const object = `${auditEntityLabels(t)[entry.entity]}${entry.entityId ? ` #${entry.entityId}` : ""}`;
  const href =
    entry.entityId && entry.action !== "DELETE" ? objectHref(entry.entity, entry.entityId) : null;
  // Web is the usual place; a system row already says "Tizim".
  const source =
    entry.source !== "WEB" && !(entry.source === "SYSTEM" && !entry.actor)
      ? auditSourceLabels(t)[entry.source]
      : null;

  return (
    <>
      <TableRow
        className={cn(
          "group/row [&>td]:py-2.5 [&>td]:align-top",
          opens && "cursor-pointer",
          open && "border-b-0",
        )}
        onClick={opens ? toggleFromRow : undefined}
      >
        <TableCell className="text-muted-foreground tabular-nums">
          <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
        </TableCell>

        {/* Names and objects stay on one line; the changes column takes what's left. */}
        <TableCell>
          <div className="flex flex-col">
            <Actor entry={entry} t={t} />
            {source || entry.ip ? (
              <span className="text-xs text-muted-foreground">
                {source}
                {source && entry.ip ? " · " : null}
                {entry.ip ? (
                  <span title={entry.userAgent ?? undefined}>
                    {t("auditEntry.ip", { ip: displayIp(entry.ip) })}
                  </span>
                ) : null}
              </span>
            ) : null}
          </div>
        </TableCell>

        <TableCell>
          <AuditActionBadge action={entry.action} />
        </TableCell>

        <TableCell className="min-w-36">
          <div className="flex items-start gap-1">
            {href ? (
              <Link href={href} className="font-medium underline-offset-4 hover:underline">
                {object}
              </Link>
            ) : (
              <span className="font-medium">{object}</span>
            )}
            {onShowObjectHistory && entry.entityId ? (
              <button
                type="button"
                className="-my-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                aria-label={t("auditEntry.objectHistory", { object })}
                title={t("auditEntry.objectHistory", { object })}
                onClick={() => onShowObjectHistory(entry.entity, entry.entityId!)}
              >
                <HistoryIcon className="size-3.5" />
              </button>
            ) : null}
          </div>
          <OrderNote entry={entry} context={context} />
        </TableCell>

        {/* One line, cut where the column ends. */}
        <TableCell className="w-full max-w-0">
          {line.length || reason ? (
            <div className="flex min-w-0 items-baseline gap-2.5">
              <span className="min-w-0 truncate">
                {line.map((change) => (
                  <span key={change.field} className="mr-4.5">
                    <span className="text-muted-foreground">{change.label}</span>{" "}
                    <ChangeValue change={change} />
                  </span>
                ))}
                {reason ? (
                  <span>
                    <span className="text-muted-foreground">{t("auditEntry.reason")}</span>{" "}
                    {reason}
                  </span>
                ) : null}
              </span>
              {texts.length > 1 ? (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {t("auditEntry.fieldCount", { count: texts.length })}
                </span>
              ) : null}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </TableCell>

        <TableCell className="w-0 pr-3">
          {opens ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={open ? drawerId : undefined}
              aria-label={t("auditEntry.details")}
              title={t("auditEntry.details")}
              className="-my-0.5 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground group-hover/row:text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              onClick={() => setOpen((wasOpen) => !wasOpen)}
            >
              <ChevronDownIcon
                className={cn("size-4 transition-transform", open && "rotate-180")}
              />
            </button>
          ) : null}
        </TableCell>
      </TableRow>

      {open ? (
        <TableRow id={drawerId} className="bg-muted/50 hover:bg-muted/50">
          <TableCell colSpan={6} className="px-3.5 pt-1 pb-3.5 whitespace-normal">
            <AuditChangeColumns entry={entry} names={names} />
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}

/** A changed field as text: its label, the old value and the new one (null when there's none). */
type ChangeText = {
  field: string;
  label: string;
  before: string | null;
  after: string | null;
  wide: boolean;
};

function changeTexts(entry: AuditLogView, names: Names, t: Translator): ChangeText[] {
  const currencies = changeCurrencies(entry);
  const format: FormatContext = { t, entity: entry.entity, currency: currencies.after, ...names };
  return auditChanges(entry).map((change) => {
    // Old money keeps its own currency when the currency changed too.
    const before =
      change.before === undefined
        ? null
        : formatAuditValue(change.field, change.before, { ...format, currency: currencies.before });
    const after =
      change.after === undefined ? null : formatAuditValue(change.field, change.after, format);
    return {
      field: change.field,
      label: auditFieldLabel(t, change.field, entry.entity),
      before,
      after,
      wide: isWideChange(before, after),
    };
  });
}

function reasonText(entry: AuditLogView, t: Translator): string | null {
  const reason = auditReason(entry);
  if (!reason) return null;
  return SESSION_REASONS[reason] ? t(SESSION_REASONS[reason]) : reason;
}

/** The drawer: every field of a row in its own little column, then the reason. */
export function AuditChangeColumns({ entry, names }: { entry: AuditLogView; names: Names }) {
  const t = useTranslations();
  const texts = changeTexts(entry, names, t);
  const reason = reasonText(entry, t);
  return (
    <>
      {texts.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-y-2.5 overflow-hidden rounded-lg border bg-card">
          {texts.map((change) => (
            <div
              key={change.field}
              data-slot="audit-column"
              className={cn(
                "-ml-px flex min-w-0 flex-col gap-0.5 border-l px-3 py-2",
                change.wide && "col-span-full",
              )}
            >
              <span className="text-xs text-muted-foreground">{change.label}</span>
              <span className="break-words">
                <ChangeValue change={change} />
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {reason ? (
        <p className={cn("whitespace-pre-line", texts.length > 0 && "mt-2.5")}>
          <span className="text-muted-foreground">{t("auditEntry.reason")}: </span>
          {reason}
        </p>
      ) : null}
    </>
  );
}

function Actor({ entry, t }: { entry: AuditLogView; t: Translator }) {
  if (entry.actor) {
    return (
      <span className="font-medium text-foreground">
        {entry.actor.fullName}
        {entry.actor.active ? null : (
          <span className="font-normal text-muted-foreground"> {t("common.leftShort")}</span>
        )}
      </span>
    );
  }
  return (
    <span className="text-muted-foreground">
      {entry.actorId === null ? t("auditEntry.system") : t("common.ochirilganXodim")}
    </span>
  );
}

function ChangeValue({ change }: { change: ChangeText }) {
  if (change.before === null) return <>{change.after}</>;
  if (change.after === null) return <>{change.before}</>;
  return (
    <>
      <span className="text-muted-foreground line-through decoration-muted-foreground/50">
        {change.before}
      </span>
      <ArrowRightIcon className="mx-1.5 inline size-3.5 align-[-2px] text-muted-foreground" aria-hidden />
      {change.after}
    </>
  );
}

const orderLink = (id: number) => {
  function OrderLink(chunks: ReactNode) {
    return (
      <Link href={orderRoute(id)} className="text-foreground underline-offset-4 hover:underline">
        {chunks}
      </Link>
    );
  }
  return OrderLink;
};

/**
 * Which order the row belongs to (the log only), or how a payment moved between orders.
 * In an order's own story, a move is said from that order's side.
 */
function OrderNote({ entry, context }: { entry: AuditLogView; context: AuditListContext }) {
  const t = useTranslations();
  const move = orderMove(entry);
  let note: ReactNode = null;
  if (move && context.kind === "order") {
    if (move.from !== context.orderId) {
      note = t.rich("auditEntry.movedFrom", { id: move.from, link: orderLink(move.from) });
    } else if (move.to === null) {
      note = t("auditEntry.takenOff");
    } else {
      note = t.rich("auditEntry.movedTo", { id: move.to, link: orderLink(move.to) });
    }
  } else if (move) {
    note =
      move.to === null
        ? t.rich("auditEntry.takenOffOrder", { id: move.from, link: orderLink(move.from) })
        : t.rich("auditEntry.movedBetween", {
            from: move.from,
            to: move.to,
            origin: orderLink(move.from),
            target: orderLink(move.to),
          });
  } else if (
    context.kind === "log" &&
    entry.orderId &&
    !(entry.entity === "orders" || entry.entity === "order_manager_shares")
  ) {
    note = t.rich("auditEntry.order", { id: entry.orderId, link: orderLink(entry.orderId) });
  }
  return note ? <p className="mt-0.5 text-xs whitespace-normal text-muted-foreground">{note}</p> : null;
}
