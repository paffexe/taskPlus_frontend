"use client";

import { PinIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { IconActionButton } from "@/shared/ui/icon-action-button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { MAX_PINNED_PROJECTS, usePinnedProjects } from "../model/pinned-projects";

const FULL_REASON = `koʻpi bilan ${MAX_PINNED_PROJECTS} ta loyiha biriktiriladi`;

/** "Biriktirish" on the project page: puts the project under "Loyihalar" in the sidebar. */
export function PinProjectButton({ projectId }: { projectId: number }) {
  const { isPinned, full, pin, unpin } = usePinnedProjects();
  const pinned = isPinned(projectId);
  const locked = !pinned && full;

  const button = (
    <Button
      variant={pinned ? "secondary" : "outline"}
      aria-pressed={pinned}
      aria-disabled={locked || undefined}
      className={cn(locked && "cursor-not-allowed opacity-50")}
      onClick={locked ? undefined : () => (pinned ? unpin(projectId) : pin(projectId))}
    >
      <PinIcon data-icon="inline-start" className={cn(pinned && "fill-current")} />
      {pinned ? "Biriktirilgan" : "Biriktirish"}
    </Button>
  );

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>
        {pinned
          ? "Yon paneldan olib tashlash"
          : locked
            ? `Biriktirib boʻlmaydi: ${FULL_REASON}`
            : "Yon panelda “Loyihalar” ostida koʻrsatish"}
      </TooltipContent>
    </Tooltip>
  );
}

/** The same, as a small icon button for a table row. */
export function PinProjectRowButton({ projectId }: { projectId: number }) {
  const { isPinned, full, pin, unpin } = usePinnedProjects();
  const pinned = isPinned(projectId);
  return (
    <IconActionButton
      label={pinned ? "Yon paneldan olib tashlash" : "Yon panelga biriktirish"}
      tone="info"
      lockedReason={!pinned && full ? FULL_REASON : null}
      onClick={() => (pinned ? unpin(projectId) : pin(projectId))}
    >
      <PinIcon className={cn(pinned && "fill-current")} />
    </IconActionButton>
  );
}
