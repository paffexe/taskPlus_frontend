import { cn } from "@/shared/lib/cn";
import { daysBetween, formatDateOnly, todayDateOnly } from "@/shared/lib/format-date";
import type { RequestListItem } from "../api/change-requests";
import { isRequestOpen } from "../model/status";
import { useTranslations } from "next-intl";

/** Days before the deadline from which an open request is shown as close to it. */
const SOON_DAYS = 3;

/** The deadline (DD.MM.YYYY) and, under it, "N kun kechikdi" / "N kun qoldi". */
export function RequestDeadline({
  request,
}: {
  request: Pick<RequestListItem, "status" | "deadline" | "daysLate">;
}) {
  const t = useTranslations();
  if (!request.deadline) return <span className="text-muted-foreground">—</span>;
  const late = !!request.daysLate && request.daysLate > 0;
  const left = daysBetween(todayDateOnly(), request.deadline);
  const soon = !late && isRequestOpen(request.status) && left >= 0 && left <= SOON_DAYS;
  return (
    <span className="flex flex-col tabular-nums">
      <span className={cn(request.status === "REJECTED" && "text-muted-foreground line-through")}>
        {formatDateOnly(request.deadline)}
      </span>
      {late ? (
        <span className="text-xs font-medium text-destructive">{t("common.daysLate", { daysLate: request.daysLate ?? 0 })}</span>
      ) : soon ? (
        <span className="text-xs text-warning">{left === 0 ? t("changeRequest.requestDeadline.bugunOxirgiKun") : t("common.daysLeft", { left })}</span>
      ) : null}
    </span>
  );
}
