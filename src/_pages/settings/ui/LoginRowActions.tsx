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

type LoginRowActionsProps = {
  employee: LoginUserDto;
  isSelf: boolean;
  /** Why this actor can't change the employee's login, or null if they can. */
  lockedReason: string | null;
  onEdit: () => void;
};

/** Give a login, change it or take it away; your own row points to your account page. */
export function LoginRowActions({ employee, isSelf, lockedReason, onEdit }: LoginRowActionsProps) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const removeCredentials = useRemoveUserCredentials(employee.id);

  // The backend doesn't let anyone change their own login here.
  if (isSelf) {
    return (
      <Button variant="link" size="sm" className="h-auto px-0 text-muted-foreground" asChild>
        <Link href={routes.account}>Hisobimda oʻzgartirish</Link>
      </Button>
    );
  }

  if (!employee.hasLogin && !lockedReason) {
    return (
      <Button variant="outline" size="sm" onClick={onEdit}>
        <LogInIcon data-icon="inline-start" />
        Login berish
      </Button>
    );
  }

  const remove = () =>
    removeCredentials.mutate(undefined, {
      onSuccess: () =>
        toast.success("Login olib tashlandi", {
          description: employee.fullName,
        }),
      onError: (error) =>
        toast.error(getLoginActionError(error), {
          description: employee.fullName,
        }),
    });

  return (
    <div className="flex items-center justify-end gap-0.5">
      <IconActionButton
        label={employee.hasLogin ? "Login yoki parolni oʻzgartirish" : "Login berish"}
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
            label="Loginni olib tashlash"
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
                  {employee.fullName}ning logini olib tashlansinmi?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Xodim saytga kira olmaydi va barcha qurilmalardan chiqariladi. Keyin yangi login
                  berish mumkin.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={remove}>
                  Loginni olib tashlash
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
