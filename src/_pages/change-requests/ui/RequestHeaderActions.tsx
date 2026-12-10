"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArchiveIcon,
  BanIcon,
  CheckIcon,
  ClipboardListIcon,
  EllipsisIcon,
  PencilIcon,
  PlayIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  Trash2Icon,
  Undo2Icon,
  UserRoundPlusIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { RequestCard, RequestStatus } from "@/entities/change-request";
import { routes } from "@/shared/config";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Spinner } from "@/shared/ui/spinner";
import { requestDoneMessages, useRequestAction } from "../api/request-mutations";
import { requestAccess } from "../model/request-access";
import { getRequestActionError } from "../model/request-error";
import { ConfirmRequestAction } from "./ConfirmRequestAction";
import { RequestAssigneeDialog } from "./RequestAssigneeDialog";
import { RequestConvertDialog } from "./RequestConvertDialog";
import { RequestFormDialog } from "./RequestFormDialog";
import { RequestManagerDialog } from "./RequestManagerDialog";
import { moveLabel, useRequestMove } from "./RequestMoveDialog";
import { useTranslations } from "next-intl";

type Open = "edit" | "assignee" | "manager" | "convert";

function moveIcon(from: RequestStatus, to: RequestStatus) {
  if (from === "REJECTED") return <RotateCcwIcon data-icon="inline-start" />;
  if (from === "DONE") return <Undo2Icon data-icon="inline-start" />;
  return to === "DONE" ? (
    <CheckIcon data-icon="inline-start" />
  ) : (
    <PlayIcon data-icon="inline-start" />
  );
}

/**
 * The request page's buttons: the next step (the main one filled), edit, and the rest in a
 * menu (assignee, manager, turn into an order, reject, archive, delete for good). Restoring is
 * in the "arxivda" banner.
 */
export function RequestHeaderActions({
  request,
  permissions,
  userId,
}: {
  request: RequestCard;
  permissions: readonly string[];
  userId: number | undefined;
}) {
  const t = useTranslations();
  const router = useRouter();
  const action = useRequestAction(request.id);
  const access = requestAccess(request, permissions, userId);
  const move = useRequestMove({ canUpdate: access.canUpdate });
  const [open, setOpen] = useState<Open | null>(null);
  const [confirm, setConfirm] = useState<"archive" | "delete" | null>(null);
  const dialog = (name: Open) => ({
    open: open === name,
    onOpenChange: (next: boolean) => setOpen(next ? name : null),
  });

  const canReject = access.moves.includes("REJECTED");
  const steps = access.moves.filter((to) => to !== "REJECTED");
  // A new request's next step is finding someone to do it.
  const assignFirst = access.canAssign && !request.assignee;
  const busy = move.busyId === request.id;

  const work = access.canSetManager || (access.canAssign && !assignFirst) || access.canConvert;
  const removal = access.canArchive || access.canDelete;

  const run = (kind: "archive" | "delete") =>
    action.mutate(kind, {
      onSuccess: () => {
        toast.success(requestDoneMessages(t)[kind]);
        if (kind === "delete") router.replace(routes.changeRequests);
      },
      onError: (error) => toast.error(getRequestActionError(t, error)),
    });

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {assignFirst ? (
        <Button onClick={() => setOpen("assignee")}>
          <UserRoundPlusIcon data-icon="inline-start" />
          {t("changeRequests.requestHeaderActions.xodimgaBiriktirish")}
        </Button>
      ) : null}
      {steps.map((to, index) => (
        <Button
          key={to}
          // Sending finished work back is not the expected next step.
          variant={index === 0 && request.status !== "DONE" ? "default" : "outline"}
          disabled={busy}
          onClick={() => move.request(request, to)}
        >
          {busy && index === 0 ? (
            <Spinner data-icon="inline-start" />
          ) : (
            moveIcon(request.status, to)
          )}
          {moveLabel(t, request.status, to)}
        </Button>
      ))}
      {access.canEdit ? (
        <Button variant="outline" onClick={() => setOpen("edit")}>
          <PencilIcon data-icon="inline-start" />
          {t("common.tahrirlash")}
        </Button>
      ) : null}
      {work || canReject || removal ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label={t("common.boshqaAmallar")}>
              {action.isPending ? <Spinner /> : <EllipsisIcon />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            {access.canAssign && !assignFirst ? (
              <DropdownMenuItem onSelect={() => setOpen("assignee")}>
                <UserRoundPlusIcon />
                {t("changeRequests.requestHeaderActions.ijrochiniAlmashtirish")}
              </DropdownMenuItem>
            ) : null}
            {access.canSetManager ? (
              <DropdownMenuItem onSelect={() => setOpen("manager")}>
                <RefreshCwIcon />
                {t("common.menejerniAlmashtirish")}
              </DropdownMenuItem>
            ) : null}
            {access.canConvert ? (
              <DropdownMenuItem onSelect={() => setOpen("convert")}>
                <ClipboardListIcon />
                {t("common.buyurtmagaAylantirish")}
              </DropdownMenuItem>
            ) : null}
            {canReject ? (
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => move.request(request, "REJECTED")}
              >
                <BanIcon />
                {t("common.radEtish")}
              </DropdownMenuItem>
            ) : null}
            {(work || canReject) && removal ? <DropdownMenuSeparator /> : null}
            {access.canArchive ? (
              <DropdownMenuItem disabled={action.isPending} onSelect={() => setConfirm("archive")}>
                <ArchiveIcon />
                {t("common.arxivlash")}
              </DropdownMenuItem>
            ) : null}
            {access.canDelete ? (
              <DropdownMenuItem
                variant="destructive"
                disabled={action.isPending}
                onSelect={() => setConfirm("delete")}
              >
                <Trash2Icon />
                {t("common.butunlayOchirish")}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      {access.canEdit ? (
        <RequestFormDialog mode="edit" request={request} {...dialog("edit")} />
      ) : null}
      {access.canAssign ? <RequestAssigneeDialog request={request} {...dialog("assignee")} /> : null}
      {access.canSetManager ? (
        <RequestManagerDialog kind="request" request={request} {...dialog("manager")} />
      ) : null}
      {access.canConvert ? <RequestConvertDialog request={request} {...dialog("convert")} /> : null}
      {move.dialog}
      <ConfirmRequestAction
        title={request.title}
        action={confirm}
        onClose={() => setConfirm(null)}
        onConfirm={run}
      />
    </div>
  );
}
