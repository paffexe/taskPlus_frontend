import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/cn";
import { auditActionLabels, type AuditAction } from "../model/audit-log";

/**
 * Colour by meaning: made (green), changed (blue), put away (amber), brought back (teal),
 * gone or refused (red), money decisions (violet, orange, pink), sign-ins (indigo, grey).
 */
const tones: Record<AuditAction, string> = {
  CREATE: "bg-success/10 text-success [--dot:var(--color-success)]",
  UPDATE: "bg-info/10 text-info [--dot:var(--color-info)]",
  ARCHIVE: "bg-warning/10 text-warning [--dot:var(--color-warning)]",
  RESTORE: "bg-teal-500/10 text-teal-700 dark:text-teal-300 [--dot:var(--color-teal-500)]",
  DELETE: "bg-destructive/10 text-destructive [--dot:var(--color-destructive)]",
  APPROVE: "bg-violet-500/10 text-violet-700 dark:text-violet-300 [--dot:var(--color-violet-500)]",
  CANCEL: "bg-orange-500/10 text-orange-700 dark:text-orange-300 [--dot:var(--color-orange-500)]",
  REVERSE: "bg-pink-500/10 text-pink-700 dark:text-pink-300 [--dot:var(--color-pink-500)]",
  LOGIN: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 [--dot:var(--color-indigo-500)]",
  LOGIN_FAILED: "bg-destructive/10 text-destructive [--dot:var(--color-destructive)]",
  LOGOUT: "bg-muted text-muted-foreground [--dot:var(--color-muted-foreground)]",
  SEED: "bg-secondary text-secondary-foreground [--dot:var(--color-foreground)]",
};

/** What an audit row did, as a small coloured pill with a dot. */
export function AuditActionBadge({
  action,
  className,
}: {
  action: AuditAction;
  className?: string;
}) {
  const t = useTranslations();
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap",
        tones[action],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-(--dot)" />
      {auditActionLabels(t)[action]}
    </span>
  );
}
