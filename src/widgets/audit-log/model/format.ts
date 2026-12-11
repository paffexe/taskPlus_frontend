import type { AuditEntity, AuditLogView } from "@/entities/audit-log";
import { requestStatusLabels } from "@/entities/change-request";
import { orderStatusLabels, workTypeLabels } from "@/entities/order";
import { dueText, scheduleStatusLabels, type Due } from "@/entities/scheduled-payment";
import { shareKindLabels } from "@/entities/share";
import {
  paymentMethodLabels,
  paymentStageLabels,
  transactionStatusLabels,
  transactionTypeLabels,
} from "@/entities/transaction";
import { getPermissionLabel, getRoleLabel } from "@/shared/auth";
import type { MessageKey, Translator } from "@/shared/i18n";
import { formatDateOnly, formatDateTime } from "@/shared/lib/format-date";
import { CURRENCIES, formatMoney, groupDigits, type Currency } from "@/shared/lib/money";

/** What a value needs to be written out: the row's object type and currency, and names. */
export type FormatContext = {
  t: Translator;
  entity: AuditEntity;
  currency: Currency | null;
  /** An employee's name, if known. */
  employeeName: (id: number) => string | undefined;
  /** An order part's name (Backend, Frontend…), if known. */
  partName: (id: number) => string | undefined;
};

export const EMPTY_VALUE = "—";

const FIELD_LABELS: Record<string, MessageKey> = {
  name: "auditEntry.fields.name",
  fullName: "auditEntry.fields.fullName",
  title: "auditEntry.fields.title",
  moduleName: "auditEntry.fields.moduleName",
  description: "auditEntry.fields.description",
  note: "auditEntry.fields.note",
  status: "auditEntry.fields.status",
  managerId: "auditEntry.fields.managerId",
  soldById: "auditEntry.fields.soldById",
  assigneeId: "auditEntry.fields.assigneeId",
  userId: "auditEntry.fields.userId",
  receivedById: "auditEntry.fields.receivedById",
  fromManagerId: "auditEntry.fields.fromManagerId",
  toManagerId: "auditEntry.fields.toManagerId",
  clientId: "auditEntry.fields.clientId",
  projectId: "auditEntry.fields.projectId",
  orderId: "auditEntry.fields.orderId",
  serviceId: "auditEntry.fields.serviceId",
  statusId: "auditEntry.fields.statusId",
  categoryId: "auditEntry.fields.categoryId",
  parentId: "auditEntry.fields.parentId",
  requestedBy: "auditEntry.fields.requestedBy",
  receivedOn: "auditEntry.fields.receivedOn",
  doneOn: "auditEntry.fields.doneOn",
  deadline: "auditEntry.fields.deadline",
  agreedAmount: "auditEntry.fields.agreedAmount",
  agreedAt: "auditEntry.fields.agreedAt",
  startedAt: "auditEntry.fields.startedAt",
  acceptedAt: "auditEntry.fields.acceptedAt",
  deliveredAt: "auditEntry.fields.deliveredAt",
  currency: "auditEntry.fields.currency",
  workType: "auditEntry.fields.workType",
  team: "auditEntry.fields.team",
  partIds: "auditEntry.fields.partIds",
  amount: "auditEntry.fields.amount",
  paidAt: "auditEntry.fields.paidAt",
  method: "auditEntry.fields.method",
  stage: "auditEntry.fields.stage",
  type: "auditEntry.fields.type",
  payerName: "auditEntry.fields.payerName",
  receiptRef: "auditEntry.fields.receiptRef",
  defaultPrice: "auditEntry.fields.defaultPrice",
  phone: "auditEntry.fields.phone",
  telegramId: "auditEntry.fields.telegramId",
  telegramUsername: "auditEntry.fields.telegramUsername",
  department: "auditEntry.fields.department",
  position: "auditEntry.fields.position",
  hiredAt: "auditEntry.fields.hiredAt",
  username: "auditEntry.fields.username",
  key: "auditEntry.fields.key",
  permissionKeys: "auditEntry.fields.permissionKeys",
  roleIds: "auditEntry.fields.roleIds",
  level: "auditEntry.fields.level",
  kind: "auditEntry.fields.kind",
  percent: "auditEntry.fields.percent",
  fixedAmount: "auditEntry.fields.fixedAmount",
  fixedMode: "auditEntry.fields.fixedMode",
  due: "auditEntry.fields.due",
  dueOn: "auditEntry.fields.dueOn",
  afterAcceptanceDays: "auditEntry.fields.afterAcceptanceDays",
  linkedTransactionId: "auditEntry.fields.linkedTransactionId",
  unlinkedTransactionId: "auditEntry.fields.unlinkedTransactionId",
  reversedId: "auditEntry.fields.reversedId",
  isDefault: "auditEntry.fields.isDefault",
  shares: "auditEntry.fields.shares",
  sessionsRevoked: "auditEntry.fields.sessionsRevoked",
  login: "auditEntry.fields.login",
  contacts: "auditEntry.fields.contacts",
  cancelledAt: "auditEntry.fields.cancelledAt",
  archivedAt: "auditEntry.fields.archivedAt",
  roles: "auditEntry.fields.roles",
  permissions: "auditEntry.fields.permissions",
  extraPermissions: "auditEntry.fields.extraPermissions",
  hasLogin: "auditEntry.fields.hasLogin",
  passwordChanged: "auditEntry.fields.passwordChanged",
  contactsArchived: "auditEntry.fields.contactsArchived",
  isSystem: "auditEntry.fields.isSystem",
  defaultSharePercent: "auditEntry.fields.defaultSharePercent",
};

/** What happened to an employee's website login. */
const LOGIN_VALUES: Record<string, MessageKey> = {
  set: "auditEntry.loginValues.set",
  changed: "auditEntry.loginValues.changed",
  changed_own: "auditEntry.loginValues.changedOwn",
  removed: "auditEntry.loginValues.removed",
};

/** A field's name for people; a field this list doesn't know keeps its API name. */
export function auditFieldLabel(t: Translator, field: string, entity?: AuditEntity): string {
  // Sign-ins also save a `method` ("password"), which is not a payment method.
  if (field === "method" && entity && entity !== "transactions") {
    return t("auditEntry.fields.signInMethod");
  }
  // A project status's `position` is its place in the list, not a job title.
  if (field === "position" && entity === "project_statuses") {
    return t("auditEntry.fields.statusPosition");
  }
  const key = FIELD_LABELS[field];
  return key ? t(key) : field;
}

const EMPLOYEE_FIELDS = new Set([
  "managerId",
  "soldById",
  "assigneeId",
  "userId",
  "receivedById",
  "fromManagerId",
  "toManagerId",
]);
const ID_FIELDS = new Set([
  "clientId",
  "projectId",
  "orderId",
  "serviceId",
  "statusId",
  "categoryId",
  "parentId",
  "roleIds",
  "linkedTransactionId",
  "unlinkedTransactionId",
  "reversedId",
]);
/** Lists of permission keys: a role's, or an employee's extra ones. */
const PERMISSION_LISTS = new Set(["permissionKeys", "permissions", "extraPermissions"]);
const MONEY_FIELDS = new Set(["amount", "agreedAmount", "defaultPrice", "fixedAmount"]);

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
/** A date-only column inside a whole saved row comes as that day's UTC midnight. */
const UTC_MIDNIGHT = /^(\d{4}-\d{2}-\d{2})T00:00:00(\.000)?Z$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A label from `labels`, or the value itself when the list doesn't have it. */
function labelOf(labels: Record<string, string>, value: unknown): string {
  return typeof value === "string" && value in labels ? labels[value] : String(value);
}

function statusLabels(t: Translator, entity: AuditEntity): Record<string, string> {
  switch (entity) {
    case "orders":
      return orderStatusLabels(t);
    case "transactions":
      return transactionStatusLabels(t);
    case "change_requests":
      return requestStatusLabels(t);
    case "scheduled_payments":
      return scheduleStatusLabels(t);
    default:
      return {};
  }
}

function employee(id: unknown, ctx: FormatContext): string {
  const name = typeof id === "number" ? ctx.employeeName(id) : undefined;
  return name ?? ctx.t("auditEntry.employee", { id: String(id) });
}

function money(value: unknown, ctx: FormatContext): string {
  return ctx.currency ? formatMoney(String(value), ctx.currency) : groupDigits(String(value));
}

/** One person on the team: "Ali Valiyev (Backend, Frontend)". */
function teamMember(member: unknown, ctx: FormatContext): string {
  if (!isRecord(member)) return String(member);
  const parts = Array.isArray(member.partIds)
    ? member.partIds.map((id) => ctx.partName(Number(id)) ?? `#${id}`)
    : [];
  const name = employee(member.userId, ctx);
  return parts.length ? `${name} (${parts.join(", ")})` : name;
}

/** One frozen share of an approved payment: "Ali Valiyev: 100 000 UZS". */
function shareRow(row: unknown, ctx: FormatContext): string {
  if (!isRecord(row)) return String(row);
  const who =
    row.recipient === "COMPANY" || row.userId === null || row.userId === undefined
      ? ctx.t("auditEntry.company")
      : employee(row.userId, ctx);
  return row.amount === undefined ? who : `${who}: ${money(row.amount, ctx)}`;
}

function isDue(value: unknown): value is Due {
  return (
    isRecord(value) &&
    ((value.kind === "DATE" && typeof value.dueOn === "string") ||
      (value.kind === "AFTER_ACCEPTANCE" && typeof value.afterAcceptanceDays === "number"))
  );
}

/**
 * A saved value written for people: names for employee ids, money with its currency, dates
 * as the app shows them, statuses and types by their labels. Anything else as it is.
 */
export function formatAuditValue(field: string, value: unknown, ctx: FormatContext): string {
  const { t, entity } = ctx;
  if (value === null || value === undefined || value === "") return EMPTY_VALUE;
  if (typeof value === "boolean") return value ? t("auditEntry.yes") : t("auditEntry.no");

  if (field === "team" && Array.isArray(value)) {
    return value.length ? value.map((member) => teamMember(member, ctx)).join("; ") : EMPTY_VALUE;
  }
  if (field === "shares" && Array.isArray(value)) {
    return value.length ? value.map((row) => shareRow(row, ctx)).join("; ") : EMPTY_VALUE;
  }
  if (field === "partIds" && Array.isArray(value)) {
    return value.length
      ? value.map((id) => ctx.partName(Number(id)) ?? `#${id}`).join(", ")
      : EMPTY_VALUE;
  }
  if ((field === "roles" || field === "permissions") && isRecord(value)) {
    const name = (key: unknown) =>
      field === "roles" ? getRoleLabel(t, String(key)) : getPermissionLabel(t, String(key));
    const list = (side: unknown) => (Array.isArray(side) ? side.map(name) : []);
    const parts = [
      [t("auditEntry.added"), list(value.added)],
      [t("auditEntry.removed"), list(value.removed)],
    ] as const;
    const said = parts.filter(([, names]) => names.length);
    return said.length ? said.map(([label, names]) => `${label}: ${names.join(", ")}`).join("; ") : EMPTY_VALUE;
  }
  if (PERMISSION_LISTS.has(field) && Array.isArray(value)) {
    return value.length ? value.map((key) => getPermissionLabel(t, String(key))).join(", ") : EMPTY_VALUE;
  }
  if (field === "roles" && Array.isArray(value)) {
    return value.length ? value.map((key) => getRoleLabel(t, String(key))).join(", ") : EMPTY_VALUE;
  }
  if (field === "key" && typeof value === "string") {
    if (entity === "permissions") return getPermissionLabel(t, value);
    if (entity === "roles") return getRoleLabel(t, value);
  }
  if (field === "due" && isDue(value)) return dueText(t, value);

  if (Array.isArray(value)) {
    if (!value.length) return EMPTY_VALUE;
    return value.map((item) => formatAuditValue(field, item, ctx)).join(", ");
  }
  if (isRecord(value)) {
    const parts = Object.entries(value)
      .filter(([, inner]) => inner !== null && inner !== undefined && inner !== "")
      .map(([key, inner]) => `${auditFieldLabel(t, key, entity)}: ${formatAuditValue(key, inner, ctx)}`);
    return parts.length ? parts.join(", ") : EMPTY_VALUE;
  }

  if (EMPLOYEE_FIELDS.has(field)) return employee(value, ctx);
  if (ID_FIELDS.has(field)) return `#${value}`;
  if (MONEY_FIELDS.has(field)) return money(value, ctx);
  if (field === "percent" || field === "defaultSharePercent") return `${value}%`;
  if (field === "login" && typeof value === "string" && LOGIN_VALUES[value]) {
    return t(LOGIN_VALUES[value]);
  }
  if (field === "status") return labelOf(statusLabels(t, entity), value);
  if (entity === "transactions" || entity === "scheduled_payments") {
    if (field === "type") return labelOf(transactionTypeLabels(t), value);
    if (field === "method") return labelOf(paymentMethodLabels(t), value);
    if (field === "stage") return labelOf(paymentStageLabels(t), value);
  }
  if (field === "workType") return labelOf(workTypeLabels(t), value);
  if (field === "kind") return labelOf(shareKindLabels(t), value);

  if (typeof value === "string") {
    if (DATE_ONLY.test(value)) return formatDateOnly(value);
    const midnight = UTC_MIDNIGHT.exec(value);
    if (midnight) return formatDateOnly(midnight[1]);
    if (DATE_TIME.test(value) && !Number.isNaN(Date.parse(value))) return formatDateTime(value);
  }
  return String(value);
}

function currencyOf(value: unknown): Currency | null {
  if (!isRecord(value)) return null;
  const fields = isRecord(value.row) ? value.row : value;
  return CURRENCIES.includes(fields.currency as Currency) ? (fields.currency as Currency) : null;
}

/**
 * The currency of the row's old and new money. When the currency itself changed, each side
 * keeps its own; when only one side names it, it holds for both.
 */
export function changeCurrencies(row: Pick<AuditLogView, "oldValue" | "newValue">): {
  before: Currency | null;
  after: Currency | null;
} {
  const before = currencyOf(row.oldValue);
  const after = currencyOf(row.newValue);
  return { before: before ?? after, after: after ?? before };
}
