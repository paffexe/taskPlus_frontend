import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { CHANGE_REQUESTS_QUERY_KEY, apiClient } from "@/shared/api";
import type { ManagerRef } from "@/entities/manager/@x/change-request";
import type { EmployeeRef, OrderStatus } from "@/entities/order/@x/change-request";
import type { RequestStatus } from "../model/status";

/** One row of GET /change-requests (handoff §13). */
export type RequestListItem = {
  id: number;
  title: string;
  moduleName: string | null;
  status: RequestStatus;
  client: {
    id: number;
    name: string;
    parent: { id: number; name: string } | null;
    archivedAt: string | null;
  };
  project: { id: number; name: string; archivedAt: string | null };
  manager: ManagerRef;
  /** Who does it; `null` while nobody is picked. */
  assignee: EmployeeRef | null;
  /** Who asked on the client's side, as typed. */
  requestedBy: string | null;
  /** YYYY-MM-DD. */
  receivedOn: string;
  deadline: string | null;
  doneOn: string | null;
  /** Days past the deadline (to `doneOn`, or to today); `null` without one, rejected or converted. */
  daysLate: number | null;
  /** Set once the request was turned into an order. */
  order: { id: number; status: OrderStatus } | null;
  createdAt: string;
  /** The request's own archive date (its project or client may be archived instead). */
  archivedAt: string | null;
};

/** One step of a request: a status move or a change of assignee. */
export type RequestHistoryItem = {
  /** The status after the step. */
  status: RequestStatus;
  /** Who held the request after the step. */
  assignee: EmployeeRef | null;
  reason: string | null;
  /** `null`: an employee deleted for good. */
  by: EmployeeRef | null;
  at: string;
};

/** GET /change-requests/:id, and the answer of every write. */
export type RequestCard = RequestListItem & {
  description: string | null;
  updatedAt: string;
  /** Every step, oldest first. */
  history: RequestHistoryItem[];
};

export type ArchivedFilter = "false" | "true" | "all";

export type RequestSortField = "id" | "createdAt" | "receivedOn" | "deadline";

/** `?…` of GET /change-requests. */
export type RequestListParams = {
  search?: string;
  /** That client's own requests (not its branches'). */
  clientId?: number | null;
  projectId?: number | null;
  managerId?: number | null;
  assigneeId?: number | null;
  /** The request this order was made from. */
  orderId?: number | null;
  /** Empty: every status. */
  statuses?: readonly RequestStatus[];
  /** Open and past the deadline. */
  overdue?: boolean;
  archived: ArchivedFilter;
  sort: RequestSortField;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
};

export type RequestPage = {
  items: RequestListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** GET /change-requests — filtered, sorted and paged on the backend. */
function getRequests(params: RequestListParams) {
  const query = new URLSearchParams({
    archived: params.archived,
    sort: params.sort,
    order: params.order,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.search) query.set("search", params.search);
  if (params.clientId) query.set("clientId", String(params.clientId));
  if (params.projectId) query.set("projectId", String(params.projectId));
  if (params.managerId) query.set("managerId", String(params.managerId));
  if (params.assigneeId) query.set("assigneeId", String(params.assigneeId));
  if (params.orderId) query.set("orderId", String(params.orderId));
  if (params.statuses?.length) query.set("status", params.statuses.join(","));
  if (params.overdue) query.set("overdue", "true");
  return apiClient<RequestPage>(`/change-requests?${query}`);
}

export const requestQueries = {
  list: (params: RequestListParams) =>
    queryOptions({
      queryKey: [...CHANGE_REQUESTS_QUERY_KEY, "list", params],
      queryFn: () => getRequests(params),
      // Keep the current page on screen while the next one (or a new filter) loads.
      placeholderData: keepPreviousData,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...CHANGE_REQUESTS_QUERY_KEY, "detail", id],
      queryFn: () => apiClient<RequestCard>(`/change-requests/${id}`),
    }),
  /** The request an order was made from; `null` when it wasn't (or the user may not see it). */
  ofOrder: (orderId: number) =>
    queryOptions({
      queryKey: [...CHANGE_REQUESTS_QUERY_KEY, "of-order", orderId],
      queryFn: async () => {
        const page = await getRequests({
          orderId,
          archived: "all",
          sort: "id",
          order: "asc",
          page: 1,
          pageSize: 1,
        });
        return page.items[0] ?? null;
      },
    }),
};

/** POST /change-requests/reassign-manager body. */
export type ReassignRequestsDto = {
  fromManagerId: number;
  toManagerId: number;
  /** Only this project's open requests. */
  projectId?: number;
  reason?: string;
};

/** Moves every open request of one manager to another; answers how many moved (0 is fine). */
export function reassignRequests(dto: ReassignRequestsDto) {
  return apiClient<{ moved: number }>("/change-requests/reassign-manager", {
    method: "POST",
    body: JSON.stringify(dto),
  });
}
