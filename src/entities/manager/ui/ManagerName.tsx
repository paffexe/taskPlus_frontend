import { TriangleAlertIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import type { ManagerRef } from "../api/managers";

/**
 * A responsible manager's name. One who left or was archived gets a warning badge: the
 * record needs a new manager.
 */
export function ManagerName({
  manager,
  emptyText = "Biriktirilmagan",
  className,
}: {
  manager: ManagerRef | null;
  emptyText?: string;
  className?: string;
}) {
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
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className="border-warning/40 text-warning">
          <TriangleAlertIcon data-icon="inline-start" />
          Ketgan
        </Badge>
      </TooltipTrigger>
      <TooltipContent>Bu xodim ishdan ketgan yoki arxivda: yangi menejer tayinlang</TooltipContent>
    </Tooltip>
  );
}
