"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArchiveIcon, ArchiveRestoreIcon, CheckIcon, PlayIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import type { RequestListItem, RequestStatus } from "@/entities/change-request";
import { hasPermission } from "@/shared/auth";
import { IconActionButton as ActionButton } from "@/shared/ui/icon-action-button";
import { Spinner } from "@/shared/ui/spinner";
import {
  performRequestAction,
  requestDoneMessages,
  type RequestAction,
} from "../api/request-mutations";
import { parentArchivedReason, requestAccess } from "../model/request-access";
import { getRequestActionError } from "../model/request-error";
import { ConfirmRequestAction } from "./ConfirmRequestAction";
import { useTranslations } from "next-intl";

/**
 * Row buttons: start / done on the user's own requests, archive / restore (undo from the
 * toast) and permanent delete for archived ones (asks first). The rest is on the request page.
 */
export function RequestRowActions({
  request,
  permissions,
  userId,
  moving,
  onMove,
}: {
  request: RequestListItem;
  permissions: readonly string[];
  userId: number | undefined;
  /** A status move of this request is being saved. */
  moving: boolean;
  onMove: (to: RequestStatus) => void;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, setPending] = useState<RequestAction | null>(null);

  const access = requestAccess(request, permissions, userId);
  const archived = !!request.archivedAt;
  const canArchive = hasPermission(permissions, "change_requests.archive");
  const canMove = (to: RequestStatus) => access.mine && access.moves.includes(to);

  const run = async (action: RequestAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performRequestAction(queryClient, request.id, action);
      const undo: RequestAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? t("common.amalBekorQilindi") : requestDoneMessages(t)[action], {
        action:
          !isUndo && undo
            ? { label: t("common.qaytarish"), onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getRequestActionError(t, error));
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null || moving;
  const locked = parentArchivedReason(t, request);

  return (
    // Above the row's stretched link, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
      {request.status === "ASSIGNED" && canMove("IN_PROGRESS") ? (
        <ActionButton
          label={t("common.ishniBoshlash")}
          tone="info"
          disabled={busy}
          onClick={() => onMove("IN_PROGRESS")}
        >
          {moving ? <Spinner /> : <PlayIcon />}
        </ActionButton>
      ) : null}
      {canMove("DONE") ? (
        <ActionButton
          label={t("common.bajarildi")}
          tone="success"
          disabled={busy}
          onClick={() => onMove("DONE")}
        >
          <CheckIcon />
        </ActionButton>
      ) : null}
      {canArchive ? (
        archived ? (
          <ActionButton
            label={t("common.arxivdanTiklash")}
            tone="success"
            disabled={busy}
            lockedReason={locked}
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label={t("common.arxivlash")}
            tone="warning"
            disabled={busy}
            lockedReason={locked}
            onClick={() => run("archive")}
          >
            {pending === "archive" ? <Spinner /> : <ArchiveIcon />}
          </ActionButton>
        )
      ) : null}
      {access.canDelete ? (
        <>
          <ActionButton
            label={t("common.butunlayOchirish")}
            tone="destructive"
            disabled={busy}
            onClick={() => setConfirmDelete(true)}
          >
            {pending === "delete" ? <Spinner /> : <Trash2Icon />}
          </ActionButton>
          <ConfirmRequestAction
            title={request.title}
            action={confirmDelete ? "delete" : null}
            onClose={() => setConfirmDelete(false)}
            onConfirm={(action) => void run(action)}
          />
        </>
      ) : null}
    </div>
  );
}
