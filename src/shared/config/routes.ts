/** Route paths of the admin panel (TZ §4.1). Use these instead of string literals. */
export const routes = {
  login: "/login",
  dashboard: "/dashboard",
  employees: "/employees",
  clients: "/clients",
  projects: "/projects",
  services: "/services",
  orders: "/orders",
  changeRequests: "/change-requests",
  tasks: "/tasks",
  transactions: "/transactions",
  reports: "/reports",
  auditLog: "/audit-log",
  settings: "/settings",
  account: "/account",
} as const;

export type AppRoute = (typeof routes)[keyof typeof routes];

/** Employee card page: /employees/42. */
export function employeeRoute(id: number): string {
  return `${routes.employees}/${id}`;
}

/** Client card page: /clients/42. */
export function clientRoute(id: number): string {
  return `${routes.clients}/${id}`;
}

/** Project page, its "Umumiy" tab: /projects/42. */
export function projectRoute(id: number): string {
  return `${routes.projects}/${id}`;
}

/** Project page, its "Tarix" tab: /projects/42/history. */
export function projectHistoryRoute(id: number): string {
  return `${projectRoute(id)}/history`;
}

/** Project page, its "Buyurtmalar" tab: /projects/42/orders. */
export function projectOrdersRoute(id: number): string {
  return `${projectRoute(id)}/orders`;
}

/** Project page, its "Oʻzgartirish soʻrovlari" tab: /projects/42/requests. */
export function projectRequestsRoute(id: number): string {
  return `${projectRoute(id)}/requests`;
}

/** Change request page, its "Umumiy" tab: /change-requests/42. */
export function changeRequestRoute(id: number): string {
  return `${routes.changeRequests}/${id}`;
}

/** Change request page, its "Tarix" tab: /change-requests/42/history. */
export function changeRequestHistoryRoute(id: number): string {
  return `${changeRequestRoute(id)}/history`;
}

/**
 * Change requests list, filtered: /change-requests?project=7. `create` opens the "new
 * request" form (for the project, when given).
 */
export function changeRequestsRoute(filters?: {
  projectId?: number;
  managerId?: number;
  /** Every status, not only the open ones. */
  allStatuses?: boolean;
  create?: boolean;
}): string {
  const params = new URLSearchParams();
  if (filters?.projectId) params.set("project", String(filters.projectId));
  if (filters?.managerId) params.set("manager", String(filters.managerId));
  if (filters?.allStatuses) params.set("status", "all");
  if (filters?.create) params.set("new", "1");
  const query = params.toString();
  return query ? `${routes.changeRequests}?${query}` : routes.changeRequests;
}

/** Order page, its "Umumiy" tab: /orders/42. */
export function orderRoute(id: number): string {
  return `${routes.orders}/${id}`;
}

/** Order page, its "Jamoa" tab: /orders/42/team. */
export function orderTeamRoute(id: number): string {
  return `${orderRoute(id)}/team`;
}

/** Order page, its "Tarix" tab: /orders/42/history. */
export function orderHistoryRoute(id: number): string {
  return `${orderRoute(id)}/history`;
}

/** Order page, its "Toʻlovlar" tab: /orders/42/payments. */
export function orderPaymentsRoute(id: number): string {
  return `${orderRoute(id)}/payments`;
}

/** Order page, its "Toʻlov jadvali" tab: /orders/42/schedule. */
export function orderScheduleRoute(id: number): string {
  return `${orderRoute(id)}/schedule`;
}

/** Money pages, each one a sub-item of "Tranzaksiyalar" in the sidebar. */
export const transactionsRoutes = {
  all: routes.transactions,
  approval: `${routes.transactions}/approval`,
  balances: `${routes.transactions}/balances`,
  schedule: `${routes.transactions}/schedule`,
} as const;

/** One planned payment's page: /transactions/schedule/42. */
export function scheduledPaymentRoute(id: number): string {
  return `${transactionsRoutes.schedule}/${id}`;
}

/** A planned payment's due date changes: /transactions/schedule/42/history. */
export function scheduledPaymentHistoryRoute(id: number): string {
  return `${scheduledPaymentRoute(id)}/history`;
}

/** One payment's page: /transactions/42. */
export function transactionRoute(id: number): string {
  return `${routes.transactions}/${id}`;
}

/** An employee's balance and its history: /transactions/balances/42. */
export function balanceRoute(userId: number): string {
  return `${transactionsRoutes.balances}/${userId}`;
}

/**
 * Orders list, filtered: /orders?project=7&manager=3. `create` opens the "new order" form
 * (for the project, when given).
 */
export function ordersRoute(filters?: {
  clientId?: number;
  projectId?: number;
  managerId?: number;
  memberId?: number;
  /** Every status, not only the open ones. */
  allStatuses?: boolean;
  create?: boolean;
}): string {
  const params = new URLSearchParams();
  if (filters?.clientId) params.set("client", String(filters.clientId));
  if (filters?.projectId) params.set("project", String(filters.projectId));
  if (filters?.managerId) params.set("manager", String(filters.managerId));
  if (filters?.memberId) params.set("member", String(filters.memberId));
  if (filters?.allStatuses) params.set("status", "all");
  if (filters?.create) params.set("new", "1");
  const query = params.toString();
  return query ? `${routes.orders}?${query}` : routes.orders;
}

/**
 * Projects list, filtered: /projects?client=12&manager=3. `create` opens the "new project"
 * form for that client.
 */
export function projectsRoute(filters?: {
  clientId?: number;
  managerId?: number;
  create?: boolean;
}): string {
  const params = new URLSearchParams();
  if (filters?.clientId) params.set("client", String(filters.clientId));
  if (filters?.managerId) params.set("manager", String(filters.managerId));
  if (filters?.create) params.set("new", "1");
  const query = params.toString();
  return query ? `${routes.projects}?${query}` : routes.projects;
}

/** Client pages, each one a sub-item of "Mijozlar" in the sidebar. */
export const clientsRoutes = {
  companies: routes.clients,
  contacts: `${routes.clients}/contacts`,
} as const;

/** Contacts page, filtered: /clients/contacts?client=12&archived=true. */
export function clientContactsRoute(filters?: { clientId?: number; archived?: boolean }): string {
  const params = new URLSearchParams();
  if (filters?.clientId) params.set("client", String(filters.clientId));
  if (filters?.archived) params.set("archived", "true");
  const query = params.toString();
  return query ? `${clientsRoutes.contacts}?${query}` : clientsRoutes.contacts;
}

/** Settings pages: /settings/<page>, each one a sub-item of "Sozlamalar" in the sidebar. */
export const settingsRoutes = {
  roles: `${routes.settings}/roles`,
  logins: `${routes.settings}/logins`,
  projectStatuses: `${routes.settings}/project-statuses`,
  serviceCategories: `${routes.settings}/service-categories`,
  orderParts: `${routes.settings}/order-parts`,
  shares: `${routes.settings}/shares`,
} as const;

/** Saytga kirish page, searched for one employee: /settings/logins?q=ali. */
export function settingsLoginsRoute(search?: string): string {
  return search
    ? `${settingsRoutes.logins}?${new URLSearchParams({ q: search })}`
    : settingsRoutes.logins;
}

/** Employees list filtered to one role: /employees?role=3. */
export function employeesWithRoleRoute(roleId: number): string {
  return `${routes.employees}?${new URLSearchParams({ role: String(roleId) })}`;
}

/** Audit log filtered to one object's own history: /audit-log?object=orders&id=5. */
export function auditLogObjectRoute(entity: string, id: number): string {
  return `${routes.auditLog}?${new URLSearchParams({ object: entity, id: String(id) })}`;
}

/** Query parameter of the login page holding the page to return to after signing in. */
export const RETURN_TO_PARAM = "next";

/** Login page URL that brings the user back to `returnTo` (path + query) after signing in. */
export function loginUrl(returnTo?: string): string {
  const path = returnTo ? safeReturnPath(returnTo) : null;
  return path && path !== routes.dashboard
    ? `${routes.login}?${new URLSearchParams({ [RETURN_TO_PARAM]: path })}`
    : routes.login;
}

/**
 * `value` if it is a path inside this app, else `null` — so a crafted `?next=` link cannot
 * send the user to another site after login (`//evil.com`, `/\evil.com`, `https://…`).
 */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  if (value === routes.login || value.startsWith(`${routes.login}?`) || value === "/") return null;
  return value;
}
