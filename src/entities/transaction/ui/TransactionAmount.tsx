import { cn } from "@/shared/lib/cn";
import { formatSignedMoney } from "@/shared/lib/money";
import { cashFlow, type TransactionListItem } from "../model/transaction";

/** "+4 000 000 UZS" in green for money in, "−120 USD" for money out; a draft is greyed. */
export function TransactionAmount({
  item,
  className,
}: {
  item: TransactionListItem;
  className?: string;
}) {
  const flow = cashFlow(item);
  return (
    <span
      className={cn(
        "font-medium whitespace-nowrap tabular-nums",
        item.status === "DRAFT"
          ? "text-muted-foreground"
          : flow.startsWith("-")
            ? "text-foreground"
            : "text-success",
        className,
      )}
    >
      {formatSignedMoney(flow, item.currency)}
    </span>
  );
}
