/**
 * Root query key of the employees module. Other pages invalidate it when they change
 * something employees show (e.g. a role's name or permissions).
 */
export const EMPLOYEES_QUERY_KEY = ["employees"] as const;
