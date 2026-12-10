"use client";

import Link from "next/link";
import { useSession } from "@/shared/api";
import { routes } from "@/shared/config";
import { getInitials } from "@/shared/lib/get-initials";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useTranslations } from "next-intl";

/** Signed-in user's avatar in the top bar; opens the account page. */
export function HeaderAvatar() {
  const t = useTranslations();
  const { user } = useSession();
  if (!user) return null;

  const label = t("app.headerAvatar.meningHisobim", { fullName: user.fullName });

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" asChild>
          <Link href={routes.account} aria-label={label}>
            <Avatar>
              <AvatarFallback>{getInitials(user.fullName)}</AvatarFallback>
            </Avatar>
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="end">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
