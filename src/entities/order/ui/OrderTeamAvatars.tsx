import { getInitials } from "@/shared/lib/get-initials";
import { cn } from "@/shared/lib/cn";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import type { OrderTeamMember } from "../api/orders";
import { useTranslations } from "next-intl";

/** How many faces are drawn; the rest are counted ("+2"). */
const SHOWN = 4;

/** The team as overlapping initials; each one names the person and their parts on hover. */
export function OrderTeamAvatars({
  team,
  className,
}: {
  team: readonly OrderTeamMember[];
  className?: string;
}) {
  const t = useTranslations();
  if (team.length === 0) {
    return <span className={cn("text-sm text-muted-foreground", className)}>{t("order.orderTeamAvatars.tayinlanmagan")}</span>;
  }
  const shown = team.slice(0, SHOWN);
  const rest = team.length - shown.length;
  return (
    <span className={cn("relative z-10 flex w-fit items-center", className)}>
      {shown.map((member) => (
        <Tooltip key={member.user.id}>
          <TooltipTrigger asChild>
            <span
              tabIndex={0}
              aria-label={`${member.user.fullName}: ${member.parts.map((part) => part.name).join(", ")}`}
              className={cn(
                "-ml-1.5 flex size-7 items-center justify-center rounded-full border-2 border-background bg-muted text-[0.65rem] font-medium first:ml-0",
                !member.user.active && "text-muted-foreground line-through",
              )}
            >
              {getInitials(member.user.fullName)}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {member.user.fullName}
            {member.user.active ? "" : ` ${t("common.leftShort")}`}: {member.parts.map((part) => part.name).join(", ")}
          </TooltipContent>
        </Tooltip>
      ))}
      {rest > 0 ? (
        <span className="-ml-1.5 flex size-7 items-center justify-center rounded-full border-2 border-background bg-muted text-[0.65rem] font-medium text-muted-foreground">
          +{rest}
        </span>
      ) : null}
    </span>
  );
}
