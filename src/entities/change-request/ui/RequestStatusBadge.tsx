import { cn } from "@/shared/lib/cn";
import { requestStatusLabels, type RequestStatus } from "../model/status";
import { useTranslations } from "next-intl";

/** Colour by meaning: waiting, given to someone, in work, done, refused, moved to an order. */
const tones: Record<RequestStatus, string> = {
  RECEIVED: "bg-warning/10 text-warning [--dot:var(--color-warning)]",
  ASSIGNED: "bg-muted text-muted-foreground [--dot:var(--color-muted-foreground)]",
  IN_PROGRESS: "bg-info/10 text-info [--dot:var(--color-info)]",
  DONE: "bg-success/10 text-success [--dot:var(--color-success)]",
  REJECTED: "bg-destructive/10 text-destructive [--dot:var(--color-destructive)]",
  CONVERTED: "bg-violet-500/10 text-violet-700 dark:text-violet-300 [--dot:var(--color-violet-500)]",
};

/** A request's status as a small coloured pill with a dot. */
export function RequestStatusBadge({
  status,
  className,
}: {
  status: RequestStatus;
  className?: string;
}) {
  const t = useTranslations();
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap",
        tones[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-(--dot)" />
      {requestStatusLabels(t)[status]}
    </span>
  );
}
