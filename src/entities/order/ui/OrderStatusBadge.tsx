import { cn } from "@/shared/lib/cn";
import { orderStatusLabels, type OrderStatus } from "../model/status";

/** Colour by meaning: waiting, in work, with the client, sent back, done, closed, dropped. */
const tones: Record<OrderStatus, string> = {
  NEW: "bg-muted text-muted-foreground [--dot:var(--color-muted-foreground)]",
  IN_PROGRESS: "bg-info/10 text-info [--dot:var(--color-info)]",
  DELIVERED: "bg-violet-500/10 text-violet-700 dark:text-violet-300 [--dot:var(--color-violet-500)]",
  RETURNED: "bg-warning/10 text-warning [--dot:var(--color-warning)]",
  ACCEPTED: "bg-success/10 text-success [--dot:var(--color-success)]",
  CLOSED: "bg-secondary text-secondary-foreground [--dot:var(--color-foreground)]",
  CANCELLED: "bg-destructive/10 text-destructive [--dot:var(--color-destructive)]",
};

/** An order's status as a small coloured pill with a dot. */
export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap",
        tones[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-(--dot)" />
      {orderStatusLabels[status]}
    </span>
  );
}
