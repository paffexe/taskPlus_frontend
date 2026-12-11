import type { AuditLogView } from "@/entities/audit-log";

/** One field of an audit row: its value before and after (undefined = not there). */
export type AuditChange = { field: string; before: unknown; after: unknown };

type ChangeSource = Pick<AuditLogView, "action" | "entity" | "oldValue" | "newValue">;

/**
 * Columns that say nothing about the object itself: ids, timestamps, the seed run that wrote
 * it, counts worked out on read, and the history a deleted object carried with it.
 */
const BOOKKEEPING = new Set([
  "id",
  "nameKey",
  "createdAt",
  "updatedAt",
  "createdBy",
  "updatedBy",
  "deletedAt",
  "deletedBy",
  "seedRunId",
  "activeUserCount",
  "effectivePermissions",
  "history",
  "managerChanges",
  "dueChanges",
  "links",
]);

/** Fields not worth showing, by object type: a sign-in's method is always the password. */
const HIDDEN: Partial<Record<AuditLogView["entity"], ReadonlySet<string>>> = {
  sessions: new Set(["method"]),
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Nothing to show: no value, an empty list, or a record of only those ({ added: [], removed: [] }). */
const isBlank = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  value === "" ||
  (Array.isArray(value) && value.length === 0) ||
  (isRecord(value) && Object.values(value).every(isBlank));

/** A permanently deleted planned payment saves `{ row, dueChanges, links }`: the row is the object. */
function asFields(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) return value === null || value === undefined ? {} : { value };
  return isRecord(value.row) ? value.row : value;
}

/**
 * The fields an audit row changed, by their API names, in the order the backend wrote them.
 * The reason is not one of them (see auditReason), nor are bookkeeping columns or fields
 * empty on both sides.
 */
export function auditChanges(row: ChangeSource): AuditChange[] {
  // A seed run saves where and how the seed ran: details for developers, not for the log.
  if (row.entity === "seed_runs") return [];
  const hidden = HIDDEN[row.entity];
  const before = asFields(row.oldValue);
  const after = asFields(row.newValue);
  const fields = [...new Set([...Object.keys(after), ...Object.keys(before)])];
  return fields
    .filter((field) => field !== "reason" && !hidden?.has(field))
    .filter((field) => !BOOKKEEPING.has(field))
    .map((field) => ({ field, before: before[field], after: after[field] }))
    .filter((change) => !(isBlank(change.before) && isBlank(change.after)))
    .filter((change) => JSON.stringify(change.before) !== JSON.stringify(change.after));
}

/** Why it was done, when the user gave a reason. */
export function auditReason(row: Pick<AuditLogView, "newValue">): string | null {
  const reason = isRecord(row.newValue) ? row.newValue.reason : undefined;
  return typeof reason === "string" && reason.trim() ? reason : null;
}

/**
 * A draft payment moved between orders: `to` is null when an expense was taken off its order.
 * Such a row shows in both orders' stories.
 */
export function orderMove(
  row: Pick<AuditLogView, "orderId" | "fromOrderId">,
): { from: number; to: number | null } | null {
  return row.fromOrderId === null ? null : { from: row.fromOrderId, to: row.orderId };
}

/** "::ffff:192.168.1.109" (IPv4 as the server's IPv6 socket saw it) → "192.168.1.109". */
export function displayIp(ip: string): string {
  return ip.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, "");
}

/** Fields people look for first, most important first. */
const IMPORTANT = [
  "status",
  "name",
  "fullName",
  "title",
  "moduleName",
  "key",
  "amount",
  "agreedAmount",
  "defaultPrice",
  "type",
  "roles",
  "permissions",
  "login",
  "username",
  "managerId",
  "assigneeId",
  "userId",
  "team",
  "deadline",
  "due",
  "paidAt",
  "percent",
  "kind",
  "fixedAmount",
  "linkedTransactionId",
  "unlinkedTransactionId",
  "reversedId",
  "shares",
];

/** A row shows this many fields; the rest wait behind "more". */
const SHOWN = 3;

/**
 * The fields to show at once and the ones to fold away. A short list shows whole (folding one
 * field away saves nothing); a long one shows its most important fields, or its first ones
 * when few are important. Both keep the backend's order.
 */
export function splitChanges(changes: AuditChange[]): { shown: AuditChange[]; more: AuditChange[] } {
  if (changes.length <= SHOWN + 1) return { shown: changes, more: [] };
  const rank = (change: AuditChange) => {
    const index = IMPORTANT.indexOf(change.field);
    return index === -1 ? IMPORTANT.length + changes.indexOf(change) : index;
  };
  const picked = new Set([...changes].sort((a, b) => rank(a) - rank(b)).slice(0, SHOWN));
  return {
    shown: changes.filter((change) => picked.has(change)),
    more: changes.filter((change) => !picked.has(change)),
  };
}
