"use client";

import { PinIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { IconActionButton } from "@/shared/ui/icon-action-button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { MAX_PINNED_PROJECTS, usePinnedProjects } from "../model/pinned-projects";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const FULL_REASON = (t: Translator) => t("pinProject.pinProjectButton.kopiBilanTaLoyiha", { maxPinnedProjects: MAX_PINNED_PROJECTS });

/** "Biriktirish" on the project page: puts the project under "Loyihalar" in the sidebar. */
export function PinProjectButton({ projectId }: { projectId: number }) {
  const t = useTranslations();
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
      {pinned ? t("pinProject.pinProjectButton.biriktirilgan") : t("common.biriktirish")}
    </Button>
  );

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>
        {pinned
          ? t("pinProject.pinProjectButton.yonPaneldanOlibTashlash")
          : locked
            ? t("pinProject.pinProjectButton.biriktiribBolmaydi", { fullReason: FULL_REASON(t) })
            : t("pinProject.pinProjectButton.yonPaneldaLoyihalarOstida")}
      </TooltipContent>
    </Tooltip>
  );
}

/** The same, as a small icon button for a table row. */
export function PinProjectRowButton({ projectId }: { projectId: number }) {
  const t = useTranslations();
  const { isPinned, full, pin, unpin } = usePinnedProjects();
  const pinned = isPinned(projectId);
  return (
    <IconActionButton
      label={pinned ? t("pinProject.pinProjectRowButton.yonPaneldanOlibTashlash") : t("pinProject.pinProjectRowButton.yonPanelgaBiriktirish")}
      tone="info"
      lockedReason={!pinned && full ? FULL_REASON(t) : null}
      onClick={() => (pinned ? unpin(projectId) : pin(projectId))}
    >
      <PinIcon className={cn(pinned && "fill-current")} />
    </IconActionButton>
  );
}
