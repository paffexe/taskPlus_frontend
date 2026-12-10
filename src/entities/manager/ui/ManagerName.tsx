import { TriangleAlertIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import type { ManagerRef } from "../api/managers";
import { useTranslations } from "next-intl";

/**
 * A responsible manager's name. One who left or was archived gets a warning badge: the
 * record needs a new manager.
 */
export function ManagerName({
  manager,
  emptyText: emptyTextProp,
  className,
}: {
  manager: ManagerRef | null;
  emptyText?: string;
  className?: string;
}) {
  const t = useTranslations();
  const emptyText = emptyTextProp ?? t("manager.managerName.biriktirilmagan");
  if (!manager) return <span className={cn("text-muted-foreground", className)}>{emptyText}</span>;
  return (
    <span className={cn("inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1", className)}>
      <span className={cn("truncate", !manager.active && "text-muted-foreground line-through")}>
        {manager.fullName}
      </span>
      {manager.active ? null : <LeftBadge />}
    </span>
  );
}

function LeftBadge() {
  const t = useTranslations();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className="border-warning/40 text-warning">
          <TriangleAlertIcon data-icon="inline-start" />
          {t("manager.leftBadge.ketgan")}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{t("manager.leftBadge.buXodimIshdanKetgan")}</TooltipContent>
    </Tooltip>
  );
}
