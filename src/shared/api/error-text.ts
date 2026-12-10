import type { MessageKey } from "@/shared/i18n";

/** Message keys for failures that are not about a particular screen. */
export const ERROR_KEYS = {
  network: "shared.errors.network",
  server: "shared.errors.server",
  tooManyRequests: "shared.errors.tooManyRequests",
  forbidden: "shared.errors.forbidden",
  grantRule: "shared.errors.grantRule",
  unknownPermission: "shared.errors.unknownPermission",
} as const satisfies Record<string, MessageKey>;
