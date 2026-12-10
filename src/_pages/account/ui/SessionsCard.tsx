"use client";

import { CircleAlert, LogOut, MonitorSmartphone } from "lucide-react";
import { ApiError } from "@/shared/api";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Spinner } from "@/shared/ui/spinner";
import { useSignOut } from "@/features/sign-out";
import { useTranslations } from "next-intl";

export function SessionsCard() {
  const t = useTranslations();
  const signOut = useSignOut();
  const pendingScope = signOut.isPending ? signOut.variables : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("account.sessionsCard.sessiyalar")}</CardTitle>
        <CardDescription>
          {t("account.sessionsCard.hisobingizgaBirNechtaQurilmadan")}
        </CardDescription>
      </CardHeader>
      {signOut.isError ? (
        <CardContent>
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>
              {signOut.error instanceof ApiError
                ? t("account.sessionsCard.serverdaXatolikYuzBerdi")
                : t("shared.errors.network")}
            </AlertDescription>
          </Alert>
        </CardContent>
      ) : null}
      <CardFooter className="flex flex-wrap justify-end gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" disabled={signOut.isPending}>
              {pendingScope === "all-devices" ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <MonitorSmartphone data-icon="inline-start" />
              )}
              {t("account.sessionsCard.barchaQurilmalardanChiqish")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("account.sessionsCard.barchaQurilmalardanChiqilsinmi")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("account.sessionsCard.telefonBoshqaBrauzerlarVa")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.bekorQilish")}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => signOut.mutate("all-devices")}
              >
                {t("account.sessionsCard.hammasidanChiqish")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Button onClick={() => signOut.mutate("this-device")} disabled={signOut.isPending}>
          {pendingScope === "this-device" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <LogOut data-icon="inline-start" />
          )}
          {t("common.chiqish")}
        </Button>
      </CardFooter>
    </Card>
  );
}
