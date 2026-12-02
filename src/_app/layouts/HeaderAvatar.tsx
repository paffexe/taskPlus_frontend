"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import { currentUserQueries } from "@/shared/api";
import { routes } from "@/shared/config";
import { getInitials } from "@/shared/lib/get-initials";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

/** Signed-in user's avatar in the top bar; opens the account page. */
export function HeaderAvatar() {
  const { data: user, isPending } = useQuery(currentUserQueries.me());

  if (isPending) {
    return <Skeleton className="size-8 rounded-full" />;
  }

  const label = user ? `${user.fullName} — Mening hisobim` : "Mening hisobim";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" asChild>
          <Link href={routes.account} aria-label={label}>
            <Avatar>
              <AvatarFallback>{user ? getInitials(user.fullName) : <UserRound />}</AvatarFallback>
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
