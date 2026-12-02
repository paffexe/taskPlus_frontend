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

/** Employee card page: /employees/42. */
export function employeeRoute(id: number): string {
  return `${routes.employees}/${id}`;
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
