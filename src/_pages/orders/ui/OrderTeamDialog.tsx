"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CheckIcon, CircleAlert, XIcon } from "lucide-react";
import { toast } from "sonner";
import { EmployeePicker } from "@/entities/employee";
import { orderQueries, type OrderCard, type OrderPart } from "@/entities/order";
import { settingsRoutes } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { getInitials } from "@/shared/lib/get-initials";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { useSetOrderTeam } from "../api/order-mutations";
import { getOrderActionError } from "../model/order-error";
import { useTranslations } from "next-intl";

/** Backend limits (handoff §10). */
const MAX_PARTS = 10;
const MAX_MEMBERS = 50;

type Row = {
  user: { id: number; fullName: string; active: boolean };
  /** Ids of the parts ticked. */
  partIds: number[];
  /** Archived parts the person already had: they may keep them, not get them anew. */
  keptParts: OrderPart[];
};

/** Edits the whole team at once: who is on it and which parts each person does. */
export function OrderTeamDialog({
  order,
  open,
  onOpenChange,
  canManageParts,
}: {
  order: OrderCard;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `orders.manage_parts`: a link to the parts list when it is empty. */
  canManageParts: boolean;
}) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-xl">
        <TeamForm
          key={formKey}
          order={order}
          canManageParts={canManageParts}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function TeamForm({
  order,
  canManageParts,
  onBusyChange,
  onDone,
}: {
  order: OrderCard;
  canManageParts: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const formId = useId();
  const parts = useQuery(orderQueries.parts("false"));
  const save = useSetOrderTeam(order.id);
  const [rows, setRows] = useState<Row[]>(() =>
    order.team.map((member) => ({
      user: member.user,
      partIds: member.parts.map((part) => part.id),
      keptParts: member.parts.filter((part) => part.archivedAt),
    })),
  );
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeParts = parts.data ?? [];
  const missingParts = rows.some((row) => row.partIds.length === 0);

  const update = (userId: number, change: (row: Row) => Row) =>
    setRows((current) => current.map((row) => (row.user.id === userId ? change(row) : row)));
  const togglePart = (userId: number, partId: number) =>
    update(userId, (row) => ({
      ...row,
      partIds: row.partIds.includes(partId)
        ? row.partIds.filter((id) => id !== partId)
        : row.partIds.length < MAX_PARTS
          ? [...row.partIds, partId]
          : row.partIds,
    }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (missingParts) return setShowErrors(true);
    setError(null);
    onBusyChange(true);
    save.mutate(
      { members: rows.map((row) => ({ userId: row.user.id, partIds: row.partIds })) },
      {
        onSuccess: () => {
          onBusyChange(false);
          toast.success(t("orders.teamForm.jamoaSaqlandi"));
          onDone();
        },
        onError: (failure) => {
          onBusyChange(false);
          setError(getOrderActionError(t, failure));
        },
      },
    );
  };

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{t("common.jamoa")}</DialogTitle>
        <DialogDescription>
          {t("orders.teamForm.harKimgaKamidaBitta", { moduleName: order.moduleName })}
        </DialogDescription>
      </DialogHeader>

      <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-3 overflow-y-auto p-4">
        {error ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {parts.isPending ? (
          <div className="flex flex-col gap-2" aria-busy>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : parts.isError ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{t("orders.teamForm.qismlarRoyxatiniYuklabBolmadi")}</AlertDescription>
          </Alert>
        ) : activeParts.length === 0 ? (
          <Alert>
            <CircleAlert />
            <AlertDescription>
              {t("orders.teamForm.qismlarRoyxatiBoshAvval")}{canManageParts ? (
                <>
                  {" "}
                  <Link href={settingsRoutes.orderParts} className="font-medium underline underline-offset-4">
                    {t("orders.teamForm.sozlamalargaOtish")}
                  </Link>
                </>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}

        {rows.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">{t("orders.teamForm.haliHechKimYoq")}</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {rows.map((row) => {
              const offered = [
                ...activeParts,
                ...row.keptParts.filter((kept) => !activeParts.some((part) => part.id === kept.id)),
              ];
              const invalid = showErrors && row.partIds.length === 0;
              return (
                <li key={row.user.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium"
                    >
                      {getInitials(row.user.fullName)}
                    </span>
                    <span className={cn("min-w-0 flex-1 truncate font-medium", !row.user.active && "text-muted-foreground")}>
                      {row.user.fullName}
                      {row.user.active ? null : (
                        <span className="font-normal"> {" "}{t("common.leftShort")}</span>
                      )}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("orders.teamForm.niJamoadanOlibTashlash", { fullName: row.user.fullName })}
                      disabled={save.isPending}
                      onClick={() =>
                        setRows((current) => current.filter((item) => item.user.id !== row.user.id))
                      }
                    >
                      <XIcon />
                    </Button>
                  </div>
                  <div
                    role="group"
                    aria-label={t("orders.teamForm.ningQismlari", { fullName: row.user.fullName })}
                    className="flex flex-wrap gap-1.5 pl-11"
                  >
                    {offered.map((part) => {
                      const on = row.partIds.includes(part.id);
                      // An archived part can be taken away, not given again.
                      const locked = !!part.archivedAt && !on;
                      return (
                        <button
                          key={part.id}
                          type="button"
                          aria-pressed={on}
                          disabled={save.isPending || locked}
                          onClick={() => togglePart(row.user.id, part.id)}
                          className={cn(
                            "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50",
                            on
                              ? "border-primary bg-primary text-primary-foreground"
                              : "bg-background hover:bg-muted",
                            invalid && "border-destructive",
                          )}
                        >
                          {on ? <CheckIcon className="size-3" /> : null}
                          {part.name}
                          {part.archivedAt ? <span className="text-xs opacity-70">{t("orders.teamForm.arxiv")}</span> : null}
                        </button>
                      );
                    })}
                  </div>
                  {invalid ? (
                    <p className="pl-11 text-sm text-destructive">{t("common.kamidaBittaQismTanlang")}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {rows.length < MAX_MEMBERS ? (
          <EmployeePicker
            value={null}
            onChange={(employee) => {
              if (!employee) return;
              setRows((current) => [
                ...current,
                { user: { ...employee, active: true }, partIds: [], keptParts: [] },
              ]);
            }}
            excludeIds={rows.map((row) => row.user.id)}
            placeholder={t("orders.teamForm.xodimQoshish")}
            disabled={save.isPending}
          />
        ) : null}
        <p className="text-xs text-muted-foreground">
          {t("orders.teamForm.olibTashlanganOdamBuyurtma")}
        </p>
      </form>

      <DialogFooter className="m-0 border-t p-4">
        <DialogClose asChild>
          <Button variant="outline" disabled={save.isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={save.isPending || parts.isPending}>
          {save.isPending ? <Spinner data-icon="inline-start" /> : null}
          {t("common.saqlash")}
        </Button>
      </DialogFooter>
    </>
  );
}
