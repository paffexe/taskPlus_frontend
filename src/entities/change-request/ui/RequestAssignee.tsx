import { cn } from "@/shared/lib/cn";
import type { RequestListItem } from "../api/change-requests";
import { useTranslations } from "next-intl";

/** Who does the request: their name, or that nobody is picked yet. */
export function RequestAssignee({
  assignee,
  className,
}: {
  assignee: RequestListItem["assignee"];
  className?: string;
}) {
  const t = useTranslations();
  if (!assignee) {
    return <span className={cn("text-muted-foreground", className)}>{t("changeRequest.requestAssignee.biriktirilmagan")}</span>;
  }
  return (
    <span className={cn(!assignee.active && "text-muted-foreground", className)}>
      {assignee.fullName}
      {assignee.active ? null : ` ${t("common.leftShort")}`}
    </span>
  );
}
