/** Route paths of the admin panel (TZ §4.1). Use these instead of string literals. */
export const routes = {
  login: "/login",
  dashboard: "/dashboard",
  employees: "/employees",
  clients: "/clients",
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
