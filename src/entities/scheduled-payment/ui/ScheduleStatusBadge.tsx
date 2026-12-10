import { cn } from "@/shared/lib/cn";
import { scheduleStatusLabels, type ScheduleStatus } from "../model/status";
import { useTranslations } from "next-intl";

/** Colour by meaning: to come, waiting on acceptance, part in, late, paid, dropped. */
const tones: Record<ScheduleStatus, string> = {
  EXPECTED: "bg-info/10 text-info [--dot:var(--color-info)]",
  AWAITING_ACCEPTANCE: "bg-muted text-muted-foreground [--dot:var(--color-muted-foreground)]",
  PARTIAL: "bg-warning/10 text-warning [--dot:var(--color-warning)]",
  OVERDUE: "bg-destructive/10 text-destructive [--dot:var(--color-destructive)]",
  PAID: "bg-success/10 text-success [--dot:var(--color-success)]",
  CANCELLED: "bg-secondary text-secondary-foreground [--dot:var(--color-foreground)]",
};

/** A planned payment's status as a small coloured pill with a dot. */
export function ScheduleStatusBadge({
  status,
  className,
}: {
  status: ScheduleStatus;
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
      {scheduleStatusLabels(t)[status]}
    </span>
  );
}
