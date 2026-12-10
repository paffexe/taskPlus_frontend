import { cn } from "@/shared/lib/cn";
import { daysBetween, formatDateOnly, todayDateOnly } from "@/shared/lib/format-date";
import type { OrderListItem } from "../api/orders";
import { UNDELIVERED_ORDER_STATUSES } from "../model/status";
import type { Translator } from "@/shared/i18n";
import { useTranslations } from "next-intl";

/** Days before the deadline from which an open order is shown as close to it. */
const SOON_DAYS = 3;

/** How the deadline stands: late, close, or nothing to say. */
export function deadlineState(t: Translator, 
  order: Pick<OrderListItem, "status" | "deadline" | "daysLate">,
  today = todayDateOnly(),
): { tone: "late" | "soon" | null; text: string | null } {
  if (!order.deadline || order.status === "CANCELLED") return { tone: null, text: null };
  if (order.daysLate && order.daysLate > 0) {
    return { tone: "late", text: t("common.daysLate", { daysLate: order.daysLate }) };
  }
  if (!UNDELIVERED_ORDER_STATUSES.includes(order.status)) return { tone: null, text: null };
  const left = daysBetween(today, order.deadline);
  if (left === 0) return { tone: "soon", text: t("order.orderDeadline.bugunTopshirishKerak") };
  if (left > 0 && left <= SOON_DAYS) return { tone: "soon", text: t("common.daysLeft", { left }) };
  return { tone: null, text: null };
}

/** The deadline (DD.MM.YYYY) and, under it, "N kun kechikdi" / "N kun qoldi". */
export function OrderDeadline({
  order,
  className,
}: {
  order: Pick<OrderListItem, "status" | "deadline" | "daysLate">;
  className?: string;
}) {
  const t = useTranslations();
  if (!order.deadline) return <span className={cn("text-muted-foreground", className)}>—</span>;
  const state = deadlineState(t, order);
  return (
    <span className={cn("flex flex-col tabular-nums", className)}>
      <span className={cn(order.status === "CANCELLED" && "text-muted-foreground line-through")}>
        {formatDateOnly(order.deadline)}
      </span>
      {state.text ? (
        <span
          className={cn(
            "text-xs",
            state.tone === "late" ? "font-medium text-destructive" : "text-warning",
          )}
        >
          {state.text}
        </span>
      ) : null}
    </span>
  );
}
