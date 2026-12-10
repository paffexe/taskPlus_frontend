"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  BanIcon,
  CalendarClockIcon,
  EllipsisIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { plannedTitle, type PlannedListItem } from "@/entities/scheduled-payment";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Spinner } from "@/shared/ui/spinner";
import {
  performPlannedAction,
  plannedDoneMessages,
  useCancelPlanned,
  type PlannedAction,
} from "../api/schedule-mutations";
import { plannedAccess } from "../model/planned-access";
import { getScheduleError } from "../model/schedule-error";
import { ConfirmPlannedAction } from "./ConfirmPlannedAction";
import { PlannedCancelDialog } from "./PlannedCancelDialog";
import { PlannedDueDialog } from "./PlannedDueDialog";
import { PlannedFormDialog } from "./PlannedFormDialog";
import { useTranslations } from "next-intl";

type Dialog = "edit" | "due" | "cancel";

/**
 * What can be done with a planned payment: edit, move the due date, cancel or reopen,
 * archive / restore, delete for good (archived only). `row`: one "…" menu for a table row;
 * `header`: edit and due as buttons, the rest in the menu.
 */
export function PlannedActions({
  item,
  permissions,
  agreedAt,
  variant = "row",
  onDeleted,
}: {
  item: PlannedListItem;
  permissions: readonly string[];
  /** The order's agreement date (the earliest due date), when known. */
  agreedAt?: string;
  variant?: "row" | "header";
  /** After a permanent delete (a page of its own leaves then). */
  onDeleted?: () => void;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const access = plannedAccess(t, item, permissions);
  const reopen = useCancelPlanned(item.id);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null);
  const [pending, setPending] = useState<PlannedAction | null>(null);
  const title = `${plannedTitle(t, item)}, ${item.order.moduleName}`;

  const run = async (action: PlannedAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performPlannedAction(queryClient, item.id, action);
      const undo: PlannedAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? t("common.amalBekorQilindi") : plannedDoneMessages(t)[action], {
        action:
          !isUndo && undo
            ? { label: t("common.qaytarish"), onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
      if (action === "delete") onDeleted?.();
    } catch (error) {
      toast.error(getScheduleError(t, error));
    } finally {
      setPending(null);
    }
  };

  const doReopen = () =>
    reopen.mutateAsync(null).then(
      () => toast.success(t("manageScheduledPayment.plannedActions.rejadagiTolovQaytaOchildi")),
      (error) => toast.error(getScheduleError(t, error)),
    );

  const header = variant === "header";
  const inMenu = {
    edit: access.canEdit && !header,
    due: access.canMoveDue && !header,
  };
  const firstGroup = inMenu.edit || inMenu.due || access.canCancel || access.canReopen;
  const secondGroup = access.canArchive || access.canRestore || access.canDelete;
  const busy = pending !== null || reopen.isPending;

  return (
    <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-end gap-2">
      {header && access.canEdit ? (
        <Button variant="outline" onClick={() => setDialog("edit")}>
          <PencilIcon data-icon="inline-start" />
          {t("common.tahrirlash")}
        </Button>
      ) : null}
      {header && access.canMoveDue ? (
        <Button variant="outline" onClick={() => setDialog("due")}>
          <CalendarClockIcon data-icon="inline-start" />
          {t("common.muddatniOzgartirish")}
        </Button>
      ) : null}
      {firstGroup || secondGroup ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant={header ? "outline" : "ghost"}
              size={header ? "icon" : "icon-sm"}
              aria-label={t("common.amallar")}
              disabled={busy}
            >
              {busy ? <Spinner /> : <EllipsisIcon />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            {inMenu.edit ? (
              <DropdownMenuItem onSelect={() => setDialog("edit")}>
                <PencilIcon />
                {t("common.tahrirlash")}
              </DropdownMenuItem>
            ) : null}
            {inMenu.due ? (
              <DropdownMenuItem onSelect={() => setDialog("due")}>
                <CalendarClockIcon />
                {t("common.muddatniOzgartirish")}
              </DropdownMenuItem>
            ) : null}
            {access.canReopen ? (
              <DropdownMenuItem onSelect={() => void doReopen()}>
                <RotateCcwIcon />
                {t("common.qaytaOchish")}
              </DropdownMenuItem>
            ) : null}
            {access.canCancel ? (
              <DropdownMenuItem variant="destructive" onSelect={() => setDialog("cancel")}>
                <BanIcon />
                {t("common.bekorQilish")}
              </DropdownMenuItem>
            ) : null}
            {firstGroup && secondGroup ? <DropdownMenuSeparator /> : null}
            {access.canArchive ? (
              <DropdownMenuItem onSelect={() => setConfirm("archive")}>
                <ArchiveIcon />
                {t("common.arxivlash")}
              </DropdownMenuItem>
            ) : null}
            {access.canRestore ? (
              <DropdownMenuItem onSelect={() => void run("restore")}>
                <ArchiveRestoreIcon />
                {t("common.arxivdanTiklash")}
              </DropdownMenuItem>
            ) : null}
            {access.canDelete ? (
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("delete")}>
                <Trash2Icon />
                {t("common.butunlayOchirish")}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      {access.canEdit ? (
        <PlannedFormDialog
          mode="edit"
          item={item}
          open={dialog === "edit"}
          onOpenChange={(open) => setDialog(open ? "edit" : null)}
        />
      ) : null}
      {access.canMoveDue ? (
        <PlannedDueDialog
          item={item}
          agreedAt={agreedAt ?? ""}
          open={dialog === "due"}
          onOpenChange={(open) => setDialog(open ? "due" : null)}
        />
      ) : null}
      {access.canCancel ? (
        <PlannedCancelDialog
          item={item}
          open={dialog === "cancel"}
          onOpenChange={(open) => setDialog(open ? "cancel" : null)}
        />
      ) : null}
      <ConfirmPlannedAction
        title={title}
        action={confirm}
        onClose={() => setConfirm(null)}
        onConfirm={(action) => {
          setConfirm(null);
          void run(action);
        }}
      />
    </div>
  );
}
