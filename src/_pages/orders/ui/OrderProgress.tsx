import { BanIcon, CheckIcon, Undo2Icon } from "lucide-react";
import type { OrderCard, OrderStatus } from "@/entities/order";
import { cn } from "@/shared/lib/cn";
import { formatDateOnly } from "@/shared/lib/format-date";

type Step = { label: string; date: string | null };

/** How far along the main path each status is (Returned goes back to work). */
const reachedStep: Record<OrderStatus, number> = {
  NEW: 0,
  IN_PROGRESS: 1,
  RETURNED: 1,
  DELIVERED: 2,
  ACCEPTED: 3,
  CLOSED: 4,
  CANCELLED: -1,
};

/**
 * The order's way from agreement to closing, with the date of each step it has passed:
 * Kelishildi → Ish boshlandi → Topshirildi → Qabul qilindi → Yopildi.
 */
export function OrderProgress({ order }: { order: OrderCard }) {
  const steps: Step[] = [
    { label: "Kelishildi", date: order.agreedAt },
    { label: "Ish boshlandi", date: order.startedAt },
    { label: "Topshirildi", date: order.deliveredAt },
    { label: "Qabul qilindi", date: order.acceptedAt },
    { label: "Yopildi", date: null },
  ];
  const reached = reachedStep[order.status];

  return (
    <section aria-label="Buyurtma bosqichlari" className="rounded-xl border px-5 py-4">
      <ol className="grid gap-3 sm:grid-cols-5 sm:gap-0">
        {steps.map((step, index) => {
          const state =
            reached < 0
              ? "todo"
              : index < reached || (index === reached && order.status === "CLOSED")
                ? "done"
                : index === reached
                  ? "now"
                  : "todo";
          const hint =
            state === "todo" && index === 2 && order.deadline
              ? `Muddat: ${formatDateOnly(order.deadline)}`
              : order.status === "NEW" && index === 1 && order.startedAt
                ? `Reja: ${formatDateOnly(order.startedAt)}`
                : step.date && state !== "todo"
                  ? formatDateOnly(step.date)
                  : null;
          return (
            <li
              key={step.label}
              aria-current={state === "now" ? "step" : undefined}
              className={cn(
                "relative flex items-center gap-3 sm:flex-col sm:items-start sm:gap-1.5 sm:pr-3",
                // The line to the next step.
                "sm:after:absolute sm:after:top-2.5 sm:after:right-0 sm:after:left-6 sm:after:h-0.5 sm:last:after:hidden",
                state === "done" ? "sm:after:bg-primary" : "sm:after:bg-border",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "relative z-10 flex size-5.5 shrink-0 items-center justify-center rounded-full border-2 bg-background",
                  state === "done" && "border-primary bg-primary text-primary-foreground",
                  state === "now" && "border-info ring-4 ring-info/15",
                  state === "todo" && "border-border",
                )}
              >
                {state === "done" ? <CheckIcon className="size-3" strokeWidth={3} /> : null}
                {state === "now" ? <span className="size-2 rounded-full bg-info" /> : null}
              </span>
              <span className="flex flex-col">
                <span
                  className={cn(
                    "text-sm",
                    state === "todo" ? "text-muted-foreground" : "font-medium",
                  )}
                >
                  {step.label}
                </span>
                {hint ? (
                  <span className="text-xs text-muted-foreground tabular-nums">{hint}</span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      {order.status === "RETURNED" ? (
        <p className="mt-3 flex items-center gap-2 border-t pt-3 text-sm text-muted-foreground">
          <Undo2Icon className="size-4 shrink-0 text-warning" />
          Mijoz ishni qayta ishlashga qaytardi. Ish qayta boshlanganda birinchi boshlangan sana
          saqlanadi.
        </p>
      ) : null}
      {order.status === "CANCELLED" ? (
        <p className="mt-3 flex items-center gap-2 border-t pt-3 text-sm text-muted-foreground">
          <BanIcon className="size-4 shrink-0 text-destructive" />
          Buyurtma bekor qilingan. Oʻzgartirish uchun avval qayta oching.
        </p>
      ) : null}
    </section>
  );
}
