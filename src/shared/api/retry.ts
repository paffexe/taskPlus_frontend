import { ApiError } from "./client";

const MAX_RETRIES = 2;

/**
 * TanStack Query `retry` rule: retry network errors and 5xx a couple of times, never 4xx —
 * a 400/403/404 will not change on a second try, and retrying only delays the message.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status < 500) return false;
  return failureCount < MAX_RETRIES;
}
