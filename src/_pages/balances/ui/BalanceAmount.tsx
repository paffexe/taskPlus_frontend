import { cn } from "@/shared/lib/cn";
import { absMoney, formatMoney } from "@/shared/lib/money";
import type { Balance } from "../api/earnings";

/** "700 000 UZS"; paid in advance: "300 000 UZS avans". */
export function BalanceAmount({
  balance,
  className,
}: {
  balance: Balance;
  className?: string;
}) {
  const advance = balance.balance.startsWith("-");
  return (
    <span
      className={cn(
        "font-medium whitespace-nowrap tabular-nums",
        advance ? "text-warning" : balance.balance === "0" && "text-muted-foreground",
        className,
      )}
    >
      {formatMoney(absMoney(balance.balance), balance.currency)}
      {advance ? " avans" : null}
    </span>
  );
}
