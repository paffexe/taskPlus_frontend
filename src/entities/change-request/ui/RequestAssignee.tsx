import { cn } from "@/shared/lib/cn";
import type { RequestListItem } from "../api/change-requests";

/** Who does the request: their name, or that nobody is picked yet. */
export function RequestAssignee({
  assignee,
  className,
}: {
  assignee: RequestListItem["assignee"];
  className?: string;
}) {
  if (!assignee) {
    return <span className={cn("text-muted-foreground", className)}>Biriktirilmagan</span>;
  }
  return (
    <span className={cn(!assignee.active && "text-muted-foreground", className)}>
      {assignee.fullName}
      {assignee.active ? null : " (ketgan)"}
    </span>
  );
}
