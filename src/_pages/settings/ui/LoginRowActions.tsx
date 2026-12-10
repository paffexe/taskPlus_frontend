"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRoundIcon, LogInIcon, UserXIcon } from "lucide-react";
import { toast } from "sonner";
import { routes } from "@/shared/config";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { IconActionButton } from "@/shared/ui/icon-action-button";
import { Spinner } from "@/shared/ui/spinner";
import { useRemoveUserCredentials } from "../api/credentials";
import type { LoginUserDto } from "../api/logins";
import { getLoginActionError } from "../model/login-error";
import { useTranslations } from "next-intl";

type LoginRowActionsProps = {
  employee: LoginUserDto;
  isSelf: boolean;
  /** Why this actor can't change the employee's login, or null if they can. */
  lockedReason: string | null;
  onEdit: () => void;
};

/** Give a login, change it or take it away; your own row points to your account page. */
export function LoginRowActions({ employee, isSelf, lockedReason, onEdit }: LoginRowActionsProps) {
  const t = useTranslations();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const removeCredentials = useRemoveUserCredentials(employee.id);

  // The backend doesn't let anyone change their own login here.
  if (isSelf) {
    return (
      <Button variant="link" size="sm" className="h-auto px-0 text-muted-foreground" asChild>
        <Link href={routes.account}>{t("settings.loginRowActions.hisobimdaOzgartirish")}</Link>
      </Button>
    );
  }

  if (!employee.hasLogin && !lockedReason) {
    return (
      <Button variant="outline" size="sm" onClick={onEdit}>
        <LogInIcon data-icon="inline-start" />
        {t("common.loginBerish")}
      </Button>
    );
  }

  const remove = () =>
    removeCredentials.mutate(undefined, {
      onSuccess: () =>
        toast.success(t("settings.loginRowActions.loginOlibTashlandi")),
      onError: (error) =>
        toast.error(getLoginActionError(t, error)),
    });

  return (
    <div className="flex items-center justify-end gap-0.5">
      <IconActionButton
        label={employee.hasLogin ? t("settings.loginRowActions.loginYokiParolniOzgartirish") : t("common.loginBerish")}
        tone="info"
        lockedReason={lockedReason}
        disabled={removeCredentials.isPending}
        onClick={onEdit}
      >
        {employee.hasLogin ? <KeyRoundIcon /> : <LogInIcon />}
      </IconActionButton>
      {employee.hasLogin ? (
        <>
          <IconActionButton
            label={t("settings.loginRowActions.loginniOlibTashlash")}
            tone="destructive"
            lockedReason={lockedReason}
            disabled={removeCredentials.isPending}
            onClick={() => setConfirmRemove(true)}
          >
            {removeCredentials.isPending ? <Spinner /> : <UserXIcon />}
          </IconActionButton>
          <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {t("settings.loginRowActions.ningLoginiOlibTashlansinmi", { fullName: employee.fullName })}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t("settings.loginRowActions.xodimSaytgaKiraOlmaydi")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.bekorQilish")}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={remove}>
                  {t("settings.loginRowActions.loginniOlibTashlash")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
