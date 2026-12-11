import type { Translator } from "@/shared/i18n";

/** Object types the audit log records (handoff §15), in the backend's order. */
export const AUDIT_ENTITIES = [
  "users",
  "roles",
  "permissions",
  "sessions",
  "clients",
  "client_contacts",
  "projects",
  "project_statuses",
  "service_categories",
  "services",
  "orders",
  "order_parts",
  "order_manager_shares",
  "user_share_settings",
  "transactions",
  "change_requests",
  "scheduled_payments",
  "seed_runs",
] as const;
export type AuditEntity = (typeof AUDIT_ENTITIES)[number];

export const AUDIT_ACTIONS = [
  "CREATE",
  "UPDATE",
  "ARCHIVE",
  "DELETE",
  "RESTORE",
  "APPROVE",
  "CANCEL",
  "REVERSE",
  "LOGIN",
  "LOGIN_FAILED",
  "LOGOUT",
  "SEED",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export type AuditSource = "WEB" | "BOT" | "TWA" | "MOBILE" | "SYSTEM";

/** One row of GET /audit-logs: exactly what was saved, plus who did it. */
export type AuditLogView = {
  id: number;
  createdAt: string;
  /** null = the system (seed, a failed login of an unknown username, a reused token). */
  actorId: number | null;
  /** null for system rows and for an employee deleted for good. */
  actor: { id: number; fullName: string; active: boolean } | null;
  action: AuditAction;
  entity: AuditEntity;
  entityId: number | null;
  /** The order this row is part of. */
  orderId: number | null;
  /** Only on a row that moved a draft payment off an order. */
  fromOrderId: number | null;
  /** Only the fields that changed, by their API names; money is a string of digits. */
  oldValue: unknown;
  newValue: unknown;
  source: AuditSource;
  ip: string | null;
  userAgent: string | null;
};

/** What each object type is called, one object: "Buyurtma", "Toʻlov rejasi". */
export const auditEntityLabels = (t: Translator): Record<AuditEntity, string> => ({
  users: t("auditEntry.entities.users"),
  roles: t("auditEntry.entities.roles"),
  permissions: t("auditEntry.entities.permissions"),
  sessions: t("auditEntry.entities.sessions"),
  clients: t("auditEntry.entities.clients"),
  client_contacts: t("auditEntry.entities.clientContacts"),
  projects: t("auditEntry.entities.projects"),
  project_statuses: t("auditEntry.entities.projectStatuses"),
  service_categories: t("auditEntry.entities.serviceCategories"),
  services: t("auditEntry.entities.services"),
  orders: t("auditEntry.entities.orders"),
  order_parts: t("auditEntry.entities.orderParts"),
  order_manager_shares: t("auditEntry.entities.orderManagerShares"),
  user_share_settings: t("auditEntry.entities.userShareSettings"),
  transactions: t("auditEntry.entities.transactions"),
  change_requests: t("auditEntry.entities.changeRequests"),
  scheduled_payments: t("auditEntry.entities.scheduledPayments"),
  seed_runs: t("auditEntry.entities.seedRuns"),
});

/** What happened, as a short past-tense label: "Yaratildi", "Tasdiqlandi". */
export const auditActionLabels = (t: Translator): Record<AuditAction, string> => ({
  CREATE: t("auditEntry.actions.create"),
  UPDATE: t("auditEntry.actions.update"),
  ARCHIVE: t("auditEntry.actions.archive"),
  DELETE: t("auditEntry.actions.delete"),
  RESTORE: t("auditEntry.actions.restore"),
  APPROVE: t("auditEntry.actions.approve"),
  CANCEL: t("auditEntry.actions.cancel"),
  REVERSE: t("auditEntry.actions.reverse"),
  LOGIN: t("auditEntry.actions.login"),
  LOGIN_FAILED: t("auditEntry.actions.loginFailed"),
  LOGOUT: t("auditEntry.actions.logout"),
  SEED: t("auditEntry.actions.seed"),
});

export const auditSourceLabels = (t: Translator): Record<AuditSource, string> => ({
  WEB: t("auditEntry.sources.web"),
  BOT: t("auditEntry.sources.bot"),
  TWA: t("auditEntry.sources.twa"),
  MOBILE: t("auditEntry.sources.mobile"),
  SYSTEM: t("auditEntry.sources.system"),
});
