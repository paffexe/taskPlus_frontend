import type { MessageKey, Translator } from "@/shared/i18n";

/**
 * Uzbek names for permission keys and their groups (handoff §5). The backend sends English
 * descriptions; a key not listed here (added on the backend later) falls back to that text.
 */
const groupLabels: Record<string, MessageKey> = {
  users: "shared.permissionLabels.groups.users",
  roles: "shared.permissionLabels.groups.roles",
  clients: "shared.permissionLabels.groups.clients",
  projects: "shared.permissionLabels.groups.projects",
  services: "shared.permissionLabels.groups.services",
  orders: "shared.permissionLabels.groups.orders",
  change_requests: "shared.permissionLabels.groups.changeRequests",
  deliveries: "shared.permissionLabels.groups.deliveries",
  tasks: "shared.permissionLabels.groups.tasks",
  transactions: "shared.permissionLabels.groups.transactions",
  payment_schedule: "shared.permissionLabels.groups.paymentSchedule",
  shares: "shared.permissionLabels.groups.shares",
  earnings: "shared.permissionLabels.groups.earnings",
  reports: "shared.permissionLabels.groups.reports",
  audit_logs: "shared.permissionLabels.groups.auditLogs",
  settings: "shared.permissionLabels.groups.settings",
};

const permissionLabels: Record<string, MessageKey> = {
  "users.read": "shared.permissionLabels.full.usersRead",
  "users.create": "shared.permissionLabels.full.usersCreate",
  "users.update": "shared.permissionLabels.full.usersUpdate",
  "users.archive": "shared.permissionLabels.full.usersArchive",
  "users.hard_delete": "shared.permissionLabels.full.usersHardDelete",
  "users.manage_access": "shared.permissionLabels.full.usersManageAccess",
  "users.manage_credentials": "shared.permissionLabels.full.usersManageCredentials",

  "roles.read": "shared.permissionLabels.full.rolesRead",
  "roles.create": "shared.permissionLabels.full.rolesCreate",
  "roles.update": "shared.permissionLabels.full.rolesUpdate",
  "roles.archive": "shared.permissionLabels.full.rolesArchive",
  "roles.hard_delete": "shared.permissionLabels.full.rolesHardDelete",

  "clients.read": "shared.permissionLabels.full.clientsRead",
  "clients.create": "shared.permissionLabels.full.clientsCreate",
  "clients.update": "shared.permissionLabels.full.clientsUpdate",
  "clients.archive": "shared.permissionLabels.full.clientsArchive",
  "clients.hard_delete": "shared.permissionLabels.full.clientsHardDelete",

  "projects.read": "shared.permissionLabels.full.projectsRead",
  "projects.create": "shared.permissionLabels.full.projectsCreate",
  "projects.update": "shared.permissionLabels.full.projectsUpdate",
  "projects.archive": "shared.permissionLabels.full.projectsArchive",
  "projects.hard_delete": "shared.permissionLabels.full.projectsHardDelete",
  "projects.manage_statuses": "shared.permissionLabels.full.projectsManageStatuses",

  "services.read": "shared.permissionLabels.full.servicesRead",
  "services.create": "shared.permissionLabels.full.servicesCreate",
  "services.update": "shared.permissionLabels.full.servicesUpdate",
  "services.archive": "shared.permissionLabels.full.servicesArchive",
  "services.hard_delete": "shared.permissionLabels.full.servicesHardDelete",
  "services.manage_categories": "shared.permissionLabels.full.servicesManageCategories",

  "orders.read.all": "shared.permissionLabels.full.ordersReadAll",
  "orders.read.own": "shared.permissionLabels.full.ordersReadOwn",
  "orders.read_amounts": "shared.permissionLabels.full.ordersReadAmounts",
  "orders.create": "shared.permissionLabels.full.ordersCreate",
  "orders.update": "shared.permissionLabels.full.ordersUpdate",
  "orders.assign": "shared.permissionLabels.full.ordersAssign",
  "orders.archive": "shared.permissionLabels.full.ordersArchive",
  "orders.hard_delete": "shared.permissionLabels.full.ordersHardDelete",
  "orders.manage_parts": "shared.permissionLabels.full.ordersManageParts",
  "orders.revert_status": "shared.permissionLabels.full.ordersRevertStatus",

  "change_requests.read.all": "shared.permissionLabels.full.changeRequestsReadAll",
  "change_requests.read.own": "shared.permissionLabels.full.changeRequestsReadOwn",
  "change_requests.create": "shared.permissionLabels.full.changeRequestsCreate",
  "change_requests.update": "shared.permissionLabels.full.changeRequestsUpdate",
  "change_requests.assign": "shared.permissionLabels.full.changeRequestsAssign",
  "change_requests.update_own_status":
    "shared.permissionLabels.full.changeRequestsUpdateOwnStatus",
  "change_requests.archive": "shared.permissionLabels.full.changeRequestsArchive",
  "change_requests.hard_delete": "shared.permissionLabels.full.changeRequestsHardDelete",

  "deliveries.create.all": "shared.permissionLabels.full.deliveriesCreateAll",
  "deliveries.create.own": "shared.permissionLabels.full.deliveriesCreateOwn",
  "deliveries.review": "shared.permissionLabels.full.deliveriesReview",

  "tasks.read.all": "shared.permissionLabels.full.tasksReadAll",
  "tasks.read.own": "shared.permissionLabels.full.tasksReadOwn",
  "tasks.create.all": "shared.permissionLabels.full.tasksCreateAll",
  "tasks.create.own": "shared.permissionLabels.full.tasksCreateOwn",
  "tasks.update.all": "shared.permissionLabels.full.tasksUpdateAll",
  "tasks.update.own": "shared.permissionLabels.full.tasksUpdateOwn",
  "tasks.archive.all": "shared.permissionLabels.full.tasksArchiveAll",
  "tasks.archive.own": "shared.permissionLabels.full.tasksArchiveOwn",
  "tasks.hard_delete": "shared.permissionLabels.full.tasksHardDelete",
  "tasks.comment": "shared.permissionLabels.full.tasksComment",

  "transactions.read.all": "shared.permissionLabels.full.transactionsReadAll",
  "transactions.read.own": "shared.permissionLabels.full.transactionsReadOwn",
  "transactions.create": "shared.permissionLabels.full.transactionsCreate",
  "transactions.update": "shared.permissionLabels.full.transactionsUpdate",
  "transactions.archive": "shared.permissionLabels.full.transactionsArchive",
  "transactions.hard_delete": "shared.permissionLabels.full.transactionsHardDelete",
  "transactions.approve": "shared.permissionLabels.full.transactionsApprove",
  "transactions.reverse": "shared.permissionLabels.full.transactionsReverse",
  "transactions.payout": "shared.permissionLabels.full.transactionsPayout",

  "payment_schedule.read": "shared.permissionLabels.full.paymentScheduleRead",
  "payment_schedule.create": "shared.permissionLabels.full.paymentScheduleCreate",
  "payment_schedule.update": "shared.permissionLabels.full.paymentScheduleUpdate",
  "payment_schedule.archive": "shared.permissionLabels.full.paymentScheduleArchive",
  "payment_schedule.hard_delete": "shared.permissionLabels.full.paymentScheduleHardDelete",

  "shares.read": "shared.permissionLabels.full.sharesRead",
  "shares.manage": "shared.permissionLabels.full.sharesManage",

  "earnings.read.all": "shared.permissionLabels.full.earningsReadAll",
  "earnings.read.own": "shared.permissionLabels.full.earningsReadOwn",

  "reports.company": "shared.permissionLabels.full.reportsCompany",
  "reports.employees": "shared.permissionLabels.full.reportsEmployees",
  "reports.export": "shared.permissionLabels.full.reportsExport",

  "audit_logs.read": "shared.permissionLabels.full.auditLogsRead",

  "settings.read": "shared.permissionLabels.full.settingsRead",
  "settings.update": "shared.permissionLabels.full.settingsUpdate",
};

/** Uzbek name of a permission; else the backend's description, else the key itself. */
export function getPermissionLabel(
  t: Translator,
  key: string,
  description?: string | null,
): string {
  const label = permissionLabels[key];
  return label ? t(label) : (description ?? key);
}

/** Uzbek name of a permission group ("users" → "Xodimlar"). */
export function getPermissionGroupLabel(t: Translator, resource: string): string {
  const label = groupLabels[resource];
  return label ? t(label) : resource;
}

/** Groups in the order of the admin panel sections; unknown groups go last. */
const groupOrder = Object.keys(groupLabels);

export function comparePermissionGroups(a: string, b: string): number {
  const rank = (resource: string) => {
    const index = groupOrder.indexOf(resource);
    return index === -1 ? groupOrder.length : index;
  };
  return rank(a) - rank(b) || a.localeCompare(b);
}

// ── Levels: read / write / delete ────────────────────────────────────────────

/** How much a permission lets someone do: look, change, or remove. */
export type PermissionLevel = "read" | "write" | "delete";

export const PERMISSION_LEVELS: readonly PermissionLevel[] = ["read", "write", "delete"];

const permissionLevelLabels: Record<PermissionLevel, MessageKey> = {
  read: "shared.permissionLabels.levels.read",
  write: "shared.permissionLabels.levels.write",
  delete: "shared.permissionLabels.levels.delete",
};

/** "Koʻrish" / "Oʻzgartirish" / "Oʻchirish" for a level. */
export function getPermissionLevelLabel(t: Translator, level: PermissionLevel): string {
  return t(permissionLevelLabels[level]);
}

/** Resources whose every permission only shows data (reports, logs, earnings). */
const readOnlyResources = new Set(["reports", "audit_logs", "earnings"]);

/** `orders.read.all` → `read.all`. */
function actionOf(key: string): string {
  return key.slice(key.indexOf(".") + 1);
}

/** Archive and hard delete remove things; reading and reports show them; the rest change them. */
export function getPermissionLevel(key: string): PermissionLevel {
  const action = actionOf(key);
  if (action.startsWith("archive") || action === "hard_delete") return "delete";
  if (action.startsWith("read") || readOnlyResources.has(key.slice(0, key.indexOf(".")))) {
    return "read";
  }
  return "write";
}

/** Short names for use inside a group, where the group already names the thing. */
const shortActionLabels: Record<string, MessageKey> = {
  read: "shared.permissionLabels.shortActions.read",
  "read.all": "shared.permissionLabels.shortActions.readAll",
  "read.own": "shared.permissionLabels.shortActions.readOwn",
  create: "shared.permissionLabels.shortActions.create",
  update: "shared.permissionLabels.shortActions.update",
  "update.all": "shared.permissionLabels.shortActions.updateAll",
  "update.own": "shared.permissionLabels.shortActions.updateOwn",
  archive: "shared.permissionLabels.shortActions.archive",
  "archive.all": "shared.permissionLabels.shortActions.archiveAll",
  "archive.own": "shared.permissionLabels.shortActions.archiveOwn",
  hard_delete: "shared.permissionLabels.shortActions.hardDelete",
  assign: "shared.permissionLabels.shortActions.assign",
  approve: "shared.permissionLabels.shortActions.approve",
  reverse: "shared.permissionLabels.shortActions.reverse",
  payout: "shared.permissionLabels.shortActions.payout",
  comment: "shared.permissionLabels.shortActions.comment",
  review: "shared.permissionLabels.shortActions.review",
};

const shortKeyLabels: Record<string, MessageKey> = {
  "users.update": "shared.permissionLabels.shortKeys.usersUpdate",
  "users.manage_access": "shared.permissionLabels.shortKeys.usersManageAccess",
  "users.manage_credentials": "shared.permissionLabels.shortKeys.usersManageCredentials",
  "services.manage_categories": "shared.permissionLabels.shortKeys.servicesManageCategories",
  "orders.read_amounts": "shared.permissionLabels.shortKeys.ordersReadAmounts",
  "orders.manage_parts": "shared.permissionLabels.shortKeys.ordersManageParts",
  "orders.revert_status": "shared.permissionLabels.shortKeys.ordersRevertStatus",
  "change_requests.update_own_status": "shared.permissionLabels.shortKeys.changeRequestsUpdateOwnStatus",
  "shares.manage": "shared.permissionLabels.shortKeys.sharesManage",
  "tasks.create.all": "shared.permissionLabels.shortKeys.tasksCreateAll",
  "tasks.create.own": "shared.permissionLabels.shortKeys.tasksCreateOwn",
  "deliveries.create.all": "shared.permissionLabels.shortKeys.deliveriesCreateAll",
  "deliveries.create.own": "shared.permissionLabels.shortKeys.deliveriesCreateOwn",
  "transactions.create": "shared.permissionLabels.shortKeys.transactionsCreate",
  "reports.company": "shared.permissionLabels.shortKeys.reportsCompany",
  "reports.employees": "shared.permissionLabels.shortKeys.reportsEmployees",
  "reports.export": "shared.permissionLabels.shortKeys.reportsExport",
  "earnings.read.all": "shared.permissionLabels.shortKeys.earningsReadAll",
  "earnings.read.own": "shared.permissionLabels.shortKeys.earningsReadOwn",
};

/** Short label of a permission inside its group; the full label when there is none. */
export function getPermissionShortLabel(
  t: Translator,
  key: string,
  description?: string | null,
): string {
  const label = shortKeyLabels[key] ?? shortActionLabels[actionOf(key)];
  return label ? t(label) : getPermissionLabel(t, key, description);
}

/** Order inside a level: all before own, create before update, archive before hard delete. */
const actionOrder = [
  "read", "read.all", "read.own", "company", "employees", "export",
  "create", "create.all", "create.own", "update", "update.all", "update.own", "update_own_status",
  "assign", "review", "comment", "approve", "reverse", "payout",
  "manage_access", "manage_credentials", "manage_statuses", "manage_categories",
  "manage_parts", "revert_status", "manage",
  "archive", "archive.all", "archive.own", "hard_delete",
];

export function comparePermissionKeys(a: string, b: string): number {
  const rank = (key: string) => {
    const index = actionOrder.indexOf(actionOf(key));
    return index === -1 ? actionOrder.length : index;
  };
  return rank(a) - rank(b) || a.localeCompare(b);
}
