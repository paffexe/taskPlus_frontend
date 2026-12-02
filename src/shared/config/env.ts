/**
 * Public runtime configuration. Only `NEXT_PUBLIC_*` variables reach the browser.
 * The backend exposes every endpoint under `/api/v1` (TZ §7.3).
 */
export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1",
  /** From package.json `version`, injected by next.config.ts. */
  appVersion: process.env.NEXT_PUBLIC_APP_VERSION ?? "0.0.0",
} as const;
