import {
  AUDIT_ACTIONS,
  AUDIT_ENTITIES,
  type AuditAction,
  type AuditEntity,
  type AuditLogListParams,
} from "@/entities/audit-log";

export const AUDIT_PAGE_SIZE = 20;

/** Log filters, kept in the URL so they survive reloads and can be linked to. */
export type AuditFilters = {
  /** YYYY-MM-DD, Tashkent days, both included; "" for none. */
  from: string;
  to: string;
  actorId: number | null;
  entity: AuditEntity | null;
  /** One object's own history; only with `entity`. */
  entityId: number | null;
  action: AuditAction | null;
  page: number;
};

export const defaultAuditFilters: AuditFilters = {
  from: "",
  to: "",
  actorId: null,
  entity: null,
  entityId: null,
  action: null,
  page: 1,
};

const oneOf = <T extends string>(value: string | null, options: readonly T[]): T | null =>
  options.find((option) => option === value) ?? null;

const dateOnly = (value: string | null) =>
  value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : "";

const positiveInt = (value: string | null) => {
  const number = Number(value);
  return value && Number.isSafeInteger(number) && number > 0 ? number : null;
};

/** Reads filters from the URL; anything unknown falls back to the default. */
export function parseAuditFilters(params: URLSearchParams): AuditFilters {
  const entity = oneOf(params.get("object"), AUDIT_ENTITIES);
  return {
    from: dateOnly(params.get("from")),
    to: dateOnly(params.get("to")),
    actorId: positiveInt(params.get("actor")),
    entity,
    entityId: entity ? positiveInt(params.get("id")) : null,
    action: oneOf(params.get("action"), AUDIT_ACTIONS),
    page: positiveInt(params.get("page")) ?? 1,
  };
}

/** URL query for `filters`, without the defaults. */
export function serializeAuditFilters(filters: AuditFilters): string {
  const params = new URLSearchParams();
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.actorId) params.set("actor", String(filters.actorId));
  if (filters.entity) params.set("object", filters.entity);
  if (filters.entity && filters.entityId) params.set("id", String(filters.entityId));
  if (filters.action) params.set("action", filters.action);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/** Any filter set; the page doesn't count. */
export function hasActiveAuditFilters(filters: AuditFilters): boolean {
  return !!(
    filters.from ||
    filters.to ||
    filters.actorId ||
    filters.entity ||
    filters.entityId ||
    filters.action
  );
}

/** GET /audit-logs parameters. */
export function toListParams(filters: AuditFilters): AuditLogListParams {
  return {
    from: filters.from,
    to: filters.to,
    actorId: filters.actorId,
    entity: filters.entity,
    entityId: filters.entity ? filters.entityId : null,
    action: filters.action,
    page: filters.page,
    pageSize: AUDIT_PAGE_SIZE,
  };
}
