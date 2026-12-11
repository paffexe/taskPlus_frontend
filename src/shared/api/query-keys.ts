/**
 * Root query key of the employees module. Other pages invalidate it when they change
 * something employees show (e.g. a role's name or permissions).
 */
export const EMPLOYEES_QUERY_KEY = ["employees"] as const;

/** Root query key of client companies: every change to a client invalidates it. */
export const CLIENTS_QUERY_KEY = ["clients"] as const;

/** Root query key of projects and project statuses. */
export const PROJECTS_QUERY_KEY = ["projects"] as const;

/** Root query key of the service catalogue: services and service categories. */
export const SERVICES_QUERY_KEY = ["services"] as const;

/** Root query key of orders and order parts. */
export const ORDERS_QUERY_KEY = ["orders"] as const;

/** Root query key of change requests. */
export const CHANGE_REQUESTS_QUERY_KEY = ["change-requests"] as const;

/** Root query key of money: transactions, order payment summaries and earnings. */
export const TRANSACTIONS_QUERY_KEY = ["transactions"] as const;

/** Root query key of the audit log. */
export const AUDIT_LOGS_QUERY_KEY = ["audit-logs"] as const;
