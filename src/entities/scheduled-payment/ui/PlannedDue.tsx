import { cn } from "@/shared/lib/cn";
import { daysBetween, formatDateOnly, todayDateOnly } from "@/shared/lib/format-date";
import type { PlannedListItem } from "../api/scheduled-payments";
import { afterAcceptanceText } from "../model/due";
import { isScheduleOwed } from "../model/status";

/** Days before the due date from which an owed payment is shown as close to it. */
const SOON_DAYS = 3;

type DueFields = Pick<PlannedListItem, "due" | "dueOn" | "status" | "daysLate">;

/**
 * When it is due (DD.MM.YYYY) and, under it, "N kun kechikdi" / "N kun qoldi", or how the
 * date is worked out ("qabuldan 3 kun keyin") while it waits for the order's acceptance.
 */
export function PlannedDue({ item, className }: { item: DueFields; className?: string }) {
  const afterAcceptance =
    item.due.kind === "AFTER_ACCEPTANCE" ? afterAcceptanceText(item.due.afterAcceptanceDays) : null;
  if (!item.dueOn) {
    return (
      <span className={cn("flex flex-col", className)}>
        <span className="text-muted-foreground">Sana yoʻq</span>
        {afterAcceptance ? (
          <span className="text-xs text-muted-foreground">{afterAcceptance}</span>
        ) : null}
      </span>
    );
  }
  const note = dueNote(item, item.dueOn) ?? (afterAcceptance ? { tone: null, text: afterAcceptance } : null);
  return (
    <span className={cn("flex flex-col tabular-nums", className)}>
      <span className={cn(item.status === "CANCELLED" && "text-muted-foreground line-through")}>
        {formatDateOnly(item.dueOn)}
      </span>
      {note ? (
        <span
          className={cn(
            "text-xs",
            note.tone === "late"
              ? "font-medium text-destructive"
              : note.tone === "soon"
                ? "text-warning"
                : "text-muted-foreground",
          )}
        >
          {note.text}
        </span>
      ) : null}
    </span>
  );
}

function dueNote(
  item: DueFields,
  dueOn: string,
): { tone: "late" | "soon" | null; text: string } | null {
  if (item.status === "OVERDUE" && item.daysLate) {
    return { tone: "late", text: `${item.daysLate} kun kechikdi` };
  }
  if (!isScheduleOwed(item.status)) return null;
  const left = daysBetween(todayDateOnly(), dueOn);
  if (left === 0) return { tone: "soon", text: "Bugun toʻlanishi kerak" };
  if (left > 0 && left <= SOON_DAYS) return { tone: "soon", text: `${left} kun qoldi` };
  return null;
}
