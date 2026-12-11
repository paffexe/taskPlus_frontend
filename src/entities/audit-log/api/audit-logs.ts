import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import { AUDIT_LOGS_QUERY_KEY, apiClient } from "@/shared/api";
import type { AuditAction, AuditEntity, AuditLogView } from "../model/audit-log";

/** `?…` of GET /audit-logs (handoff §15). Always newest first. */
export type AuditLogListParams = {
  /** YYYY-MM-DD in Tashkent, both included; "" for none. */
  from?: string;
  to?: string;
  actorId?: number | null;
  entity?: AuditEntity | null;
  /** One object's own history; needs `entity`. */
  entityId?: number | null;
  action?: AuditAction | null;
  page: number;
  pageSize: number;
};

export type AuditLogPage = {
  items: AuditLogView[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** Rows of an order's story loaded at a time. */
export const ORDER_STORY_PAGE_SIZE = 20;

function getAuditLogs(params: AuditLogListParams & { orderId?: number }) {
  const query = new URLSearchParams({
    sort: "createdAt",
    order: "desc",
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.actorId) query.set("actorId", String(params.actorId));
  if (params.entity) query.set("entity", params.entity);
  if (params.entity && params.entityId) query.set("entityId", String(params.entityId));
  if (params.action) query.set("action", params.action);
  if (params.orderId) query.set("orderId", String(params.orderId));
  return apiClient<AuditLogPage>(`/audit-logs?${query}`);
}

export const auditLogQueries = {
  list: (params: AuditLogListParams) =>
    queryOptions({
      queryKey: [...AUDIT_LOGS_QUERY_KEY, "list", params],
      queryFn: () => getAuditLogs(params),
      placeholderData: keepPreviousData,
    }),
  /** Everything that happened to one order and its money, newest first, a page at a time. */
  orderStory: (orderId: number) =>
    infiniteQueryOptions({
      queryKey: [...AUDIT_LOGS_QUERY_KEY, "order", orderId],
      queryFn: ({ pageParam }) =>
        getAuditLogs({ orderId, page: pageParam, pageSize: ORDER_STORY_PAGE_SIZE }),
      initialPageParam: 1,
      getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    }),
};
