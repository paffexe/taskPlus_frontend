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
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const successMessages = (t: Translator): Record<EmployeeAction, string> => ({
  deactivate: t("employees.employeeStatusCard.deactivate"),
  activate: t("employees.employeeStatusCard.activate"),
  archive: t("employees.employeeStatusCard.archive"),
  restore: t("employees.employeeStatusCard.restore"),
  delete: t("employees.employeeStatusCard.delete"),
});

type EmployeeStatusCardProps = {
  employee: UserCardDto;
  permissions: readonly string[];
  /** Nobody deactivates, archives or deletes themselves (handoff §6, rule 1). */
  isSelf: boolean;
};

/** Deactivate / activate, archive / restore and permanent delete — each by its permission. */
export function EmployeeStatusCard({ employee, permissions, isSelf }: EmployeeStatusCardProps) {
  const t = useTranslations();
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
        toast.success(successMessages(t)[kind]);
        if (kind === "delete") router.replace(routes.employees);
      },
      onError: (error) => toast.error(getEmployeeActionError(t, error)),
    });

  const buttonIcon = (kind: EmployeeAction, icon: ReactNode) =>
    pending === kind ? <Spinner data-icon="inline-start" /> : icon;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("employees.employeeStatusCard.holatVaArxiv")}</CardTitle>
        <CardDescription>
          {isSelf
            ? t("employees.employeeStatusCard.ozHolatingizniOzgartiraOlmaysiz")
            : t("employees.employeeStatusCard.ishdanKetganXodimniOchirmang")}
        </CardDescription>
      </CardHeader>
      {isSelf ? null : (
        <CardContent className="flex flex-col gap-4">
          {showStatus ? (
            employee.status === "ACTIVE" ? (
              <ActionRow
                title={t("common.bloklash")}
                description={t("employees.employeeStatusCard.xodimTizimgaKiraOlmaydi")}
              >
                <ConfirmButton
                  label={t("common.bloklash")}
                  icon={buttonIcon("deactivate", <BanIcon data-icon="inline-start" />)}
                  disabled={action.isPending}
                  title={t("employees.employeeStatusCard.xodimBloklansinmi")}
                  description={t("employees.employeeStatusCard.tizimgaKiraOlmaydiVa", { fullName: employee.fullName })}
                  confirmLabel={t("common.bloklash")}
                  onConfirm={() => run("deactivate")}
                />
              </ActionRow>
            ) : (
              <ActionRow
                title={t("common.blokdanChiqarish")}
                description={t("employees.employeeStatusCard.xodimBloklanganTizimgaKira")}
              >
                <Button variant="outline" disabled={action.isPending} onClick={() => run("activate")}>
                  {buttonIcon("activate", <UserCheckIcon data-icon="inline-start" />)}
                  {t("common.blokdanChiqarish")}
                </Button>
              </ActionRow>
            )
          ) : null}

          {showStatus && showArchive ? <Separator /> : null}

          {showArchive ? (
            archived ? (
              <ActionRow
                title={t("common.arxivdanTiklash")}
                description={t("employees.employeeStatusCard.xodimYanaRoyxatlardaKorinadi")}
              >
                <Button variant="outline" disabled={action.isPending} onClick={() => run("restore")}>
                  {buttonIcon("restore", <ArchiveRestoreIcon data-icon="inline-start" />)}
                  {t("common.tiklash")}
                </Button>
              </ActionRow>
            ) : (
              <ActionRow
                title={t("common.arxivlash")}
                description={t("employees.employeeStatusCard.xodimRoyxatlardanYashiriladiVa")}
              >
                <ConfirmButton
                  label={t("common.arxivlash")}
                  icon={buttonIcon("archive", <ArchiveIcon data-icon="inline-start" />)}
                  disabled={action.isPending}
                  title={t("employees.employeeStatusCard.xodimArxivlansinmi")}
                  description={t("employees.employeeStatusCard.royxatlardanYashiriladiVaBarcha", { fullName: employee.fullName })}
                  confirmLabel={t("common.arxivlash")}
                  onConfirm={() => run("archive")}
                />
              </ActionRow>
            )
          ) : null}

          {showDelete ? (
            <>
              <Separator />
              <ActionRow
                title={t("common.butunlayOchirish")}
                description={t("employees.employeeStatusCard.xodimVaUningMalumotlari")}
              >
                <ConfirmButton
                  label={t("common.ochirish")}
                  variant="destructive"
                  icon={buttonIcon("delete", <Trash2Icon data-icon="inline-start" />)}
                  disabled={action.isPending}
                  title={t("employees.employeeStatusCard.xodimButunlayOchirilsinmi")}
                  description={t("employees.employeeStatusCard.butunlayOchiriladiBuAmalni", { fullName: employee.fullName })}
                  confirmLabel={t("common.butunlayOchirish")}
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
  const t = useTranslations();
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
          <AlertDialogCancel>{t("common.bekorQilish")}</AlertDialogCancel>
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
