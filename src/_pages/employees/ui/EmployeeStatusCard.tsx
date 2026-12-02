"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArchiveIcon, ArchiveRestoreIcon, BanIcon, Trash2Icon, UserCheckIcon } from "lucide-react";
import { toast } from "sonner";
import { hasPermission } from "@/shared/auth";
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
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { Spinner } from "@/shared/ui/spinner";
import { useEmployeeAction, type EmployeeAction } from "../api/employee-actions";
import type { UserCardDto } from "../api/users";
import { getEmployeeActionError } from "../model/employee-error";

const successMessages: Record<EmployeeAction, string> = {
  deactivate: "Xodim bloklandi",
  activate: "Xodim blokdan chiqarildi",
  archive: "Xodim arxivlandi",
  restore: "Xodim arxivdan tiklandi",
  delete: "Xodim butunlay oʻchirildi",
};

type EmployeeStatusCardProps = {
  employee: UserCardDto;
  permissions: readonly string[];
  /** Nobody deactivates, archives or deletes themselves (handoff §6, rule 1). */
  isSelf: boolean;
};

/** Deactivate / activate, archive / restore and permanent delete — each by its permission. */
export function EmployeeStatusCard({ employee, permissions, isSelf }: EmployeeStatusCardProps) {
  const router = useRouter();
  const action = useEmployeeAction(employee.id);
  const pending = action.isPending ? action.variables : null;

  const archived = !!employee.archivedAt;
  const canUpdate = hasPermission(permissions, "users.update");
  const canArchive = hasPermission(permissions, "users.archive");
  const canDelete = hasPermission(permissions, "users.hard_delete");

  const showStatus = canUpdate && !archived;
  const showArchive = canArchive;
  const showDelete = canDelete && archived;
  if (!showStatus && !showArchive && !showDelete) return null;

  const run = (kind: EmployeeAction) =>
    action.mutate(kind, {
      onSuccess: () => {
        toast.success(successMessages[kind], { description: employee.fullName });
        if (kind === "delete") router.replace(routes.employees);
      },
      onError: (error) => toast.error(getEmployeeActionError(error)),
    });

  const buttonIcon = (kind: EmployeeAction, icon: ReactNode) =>
    pending === kind ? <Spinner data-icon="inline-start" /> : icon;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Holat va arxiv</CardTitle>
        <CardDescription>
          {isSelf
            ? "Oʻz holatingizni oʻzgartira olmaysiz — buni boshqa administrator qiladi."
            : "Ishdan ketgan xodimni oʻchirmang: bloklang yoki arxivlang, tarixi saqlanadi."}
        </CardDescription>
      </CardHeader>
      {isSelf ? null : (
        <CardContent className="flex flex-col gap-4">
          {showStatus ? (
            employee.status === "ACTIVE" ? (
              <ActionRow
                title="Bloklash"
                description="Xodim tizimga kira olmaydi (holati “Nofaol” boʻladi), barcha sessiyalari yakunlanadi. Keyin blokdan chiqarish mumkin."
              >
                <ConfirmButton
                  label="Bloklash"
                  icon={buttonIcon("deactivate", <BanIcon data-icon="inline-start" />)}
                  disabled={action.isPending}
                  title="Xodim bloklansinmi?"
                  description={`${employee.fullName} tizimga kira olmaydi va barcha qurilmalardagi sessiyalari yakunlanadi.`}
                  confirmLabel="Bloklash"
                  onConfirm={() => run("deactivate")}
                />
              </ActionRow>
            ) : (
              <ActionRow
                title="Blokdan chiqarish"
                description="Xodim bloklangan: tizimga kira olmaydi. Blokdan chiqarsangiz, yana kira oladi."
              >
                <Button variant="outline" disabled={action.isPending} onClick={() => run("activate")}>
                  {buttonIcon("activate", <UserCheckIcon data-icon="inline-start" />)}
                  Blokdan chiqarish
                </Button>
              </ActionRow>
            )
          ) : null}

          {showStatus && showArchive ? <Separator /> : null}

          {showArchive ? (
            archived ? (
              <ActionRow
                title="Arxivdan tiklash"
                description="Xodim yana roʻyxatlarda koʻrinadi. Holati oʻzgarmaydi."
              >
                <Button variant="outline" disabled={action.isPending} onClick={() => run("restore")}>
                  {buttonIcon("restore", <ArchiveRestoreIcon data-icon="inline-start" />)}
                  Tiklash
                </Button>
              </ActionRow>
            ) : (
              <ActionRow
                title="Arxivlash"
                description="Xodim roʻyxatlardan yashiriladi va tizimga kira olmaydi. Tarixi saqlanadi, keyin tiklash mumkin."
              >
                <ConfirmButton
                  label="Arxivlash"
                  icon={buttonIcon("archive", <ArchiveIcon data-icon="inline-start" />)}
                  disabled={action.isPending}
                  title="Xodim arxivlansinmi?"
                  description={`${employee.fullName} roʻyxatlardan yashiriladi va barcha sessiyalari yakunlanadi. Keyin arxivdan tiklash mumkin.`}
                  confirmLabel="Arxivlash"
                  onConfirm={() => run("archive")}
                />
              </ActionRow>
            )
          ) : null}

          {showDelete ? (
            <>
              <Separator />
              <ActionRow
                title="Butunlay oʻchirish"
                description="Xodim va uning maʼlumotlari butunlay oʻchiriladi. Buni ortga qaytarib boʻlmaydi."
              >
                <ConfirmButton
                  label="Oʻchirish"
                  variant="destructive"
                  icon={buttonIcon("delete", <Trash2Icon data-icon="inline-start" />)}
                  disabled={action.isPending}
                  title="Xodim butunlay oʻchirilsinmi?"
                  description={`${employee.fullName} butunlay oʻchiriladi. Bu amalni ortga qaytarib boʻlmaydi.`}
                  confirmLabel="Butunlay oʻchirish"
                  onConfirm={() => run("delete")}
                />
              </ActionRow>
            </>
          ) : null}
        </CardContent>
      )}
    </Card>
  );
}

function ActionRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex flex-col gap-1">
        <div className="text-sm font-medium">{title}</div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ConfirmButton({
  label,
  icon,
  variant = "outline",
  disabled,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  label: string;
  icon: ReactNode;
  variant?: "outline" | "destructive";
  disabled: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={variant} disabled={disabled}>
          {icon}
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
          <AlertDialogAction
            variant={variant === "destructive" ? "destructive" : "default"}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
