import { cn } from "@/shared/lib/cn";
import { transactionStatusLabels, type TransactionListItem } from "../model/transaction";
import { useTranslations } from "next-intl";

/** "Qoralama" / "Tasdiqlangan" / "Arxivda" as a small coloured pill. */
export function TransactionStatusBadge({
  item,
}: {
  item: Pick<TransactionListItem, "status" | "archivedAt">;
}) {
  const t = useTranslations();
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit shrink-0 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap",
        item.archivedAt
          ? "bg-muted text-muted-foreground"
          : item.status === "DRAFT"
            ? "bg-warning/10 text-warning"
            : "bg-success/10 text-success",
      )}
    >
      {item.archivedAt ? t("common.arxivda") : transactionStatusLabels(t)[item.status]}
    </span>
  );
}
