/**
 * Public runtime configuration. Only `NEXT_PUBLIC_*` variables reach the browser.
 */
export const env = {
  /** Same-origin path; next.config.ts proxies /api/* to BACKEND_URL. */
  apiBaseUrl: "/api/v1",
  /** From package.json `version`, injected by next.config.ts. */
  appVersion: process.env.NEXT_PUBLIC_APP_VERSION ?? "0.0.0",
} as const;
