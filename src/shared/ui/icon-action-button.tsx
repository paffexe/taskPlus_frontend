"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

/** Icon colour by meaning: edit, harmful (block, delete), reversible (archive), restoring. */
const tones = {
  info: "text-info hover:bg-info/10 hover:text-info dark:hover:bg-info/15",
  destructive:
    "text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/15",
  warning: "text-warning hover:bg-warning/10 hover:text-warning dark:hover:bg-warning/15",
  success: "text-success hover:bg-success/10 hover:text-success dark:hover:bg-success/15",
} as const;

export type IconActionTone = keyof typeof tones;

/**
 * A small icon button for table rows, named by its tooltip. With `lockedReason` it stays
 * hoverable but does nothing, and the tooltip says why (a disabled button gets no hover).
 */
export function IconActionButton({
  label,
  tone,
  disabled,
  lockedReason,
  onClick,
  children,
}: {
  label: string;
  tone: IconActionTone;
  disabled?: boolean;
  lockedReason?: string | null;
  onClick: () => void;
  children: ReactNode;
}) {
  const locked = !!lockedReason;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          aria-disabled={locked || undefined}
          className={cn(tones[tone], locked && "cursor-not-allowed opacity-50 hover:bg-transparent")}
          disabled={disabled}
          onClick={locked ? undefined : onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{locked ? `${label}: ${lockedReason}` : label}</TooltipContent>
    </Tooltip>
  );
}
