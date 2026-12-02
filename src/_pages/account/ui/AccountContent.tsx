"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { currentUserQueries } from "@/shared/api";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { getLoadErrorMessage } from "../model/account-error";
import { AccountSummary } from "./AccountSummary";
import { PasswordForm } from "./PasswordForm";
import { ProfileForm } from "./ProfileForm";

export function AccountContent() {
  const { data: user, isPending, isError, error, refetch, isRefetching } = useQuery(
    currentUserQueries.me(),
  );

  if (isPending) {
    return (
      <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Skeleton className="h-96" />
        <div className="flex flex-col gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Maʼlumotlarni yuklab boʻlmadi</AlertTitle>
        <AlertDescription>{getLoadErrorMessage(error)}</AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isRefetching}>
            Qayta urinish
          </Button>
        </AlertAction>
      </Alert>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <AccountSummary user={user} />
      <div className="flex flex-col gap-6">
        <ProfileForm user={user} />
        <PasswordForm />
      </div>
    </div>
  );
}
