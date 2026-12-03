"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  BanIcon,
  PencilIcon,
  UserCheckIcon,
} from "lucide-react";
import { toast } from "sonner";
import { hasPermission } from "@/shared/auth";
import { Spinner } from "@/shared/ui/spinner";
import { IconActionButton as ActionButton } from "@/shared/ui/icon-action-button";
import {
  performEmployeeAction,
  undoAction,
  type EmployeeAction,
} from "../api/employee-actions";
import type { UserListItemDto } from "../api/users";
import { getEmployeeActionError } from "../model/employee-error";
import { EditEmployeeDialog } from "./EditEmployeeDialog";

const doneMessages: Record<EmployeeAction, string> = {
  deactivate: "Xodim bloklandi",
  activate: "Xodim blokdan chiqarildi",
  archive: "Xodim arxivlandi",
  restore: "Xodim arxivdan tiklandi",
  delete: "Xodim butunlay oʻchirildi",
};

type EmployeeRowActionsProps = {
  user: UserListItemDto;
  permissions: readonly string[];
  /** The signed-in user's own row: no block or archive (the backend refuses them). */
  isSelf: boolean;
};

/**
 * One-click actions on a list row: edit (dialog), block / unblock, archive / restore.
 * No confirmation step — instead every action can be undone from its toast.
 */
export function EmployeeRowActions({ user, permissions, isSelf }: EmployeeRowActionsProps) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState<EmployeeAction | null>(null);

  const archived = !!user.archivedAt;
  const active = user.status === "ACTIVE";
  const canUpdate = hasPermission(permissions, "users.update");
  const canArchive = hasPermission(permissions, "users.archive");

  // Runs outside the row's lifetime: archiving removes the row, the toast must still show.
  const run = async (action: EmployeeAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performEmployeeAction(queryClient, user.id, action);
      const undo = undoAction[action];
      toast.success(isUndo ? "Amal bekor qilindi" : doneMessages[action], {
        description: user.fullName,
        action:
          !isUndo && undo
            ? { label: "Qaytarish", onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getEmployeeActionError(error), { description: user.fullName });
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;

  return (
    // Above the row's stretched link, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
      {canUpdate && !archived ? (
        <>
          <ActionButton
            label="Tahrirlash"
            tone="info"
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            <PencilIcon />
          </ActionButton>
          <EditEmployeeDialog
            employeeId={user.id}
            fullName={user.fullName}
            open={editing}
            onOpenChange={setEditing}
          />
        </>
      ) : null}

      {canUpdate && !archived && !isSelf ? (
        active ? (
          <ActionButton
            label="Bloklash"
            tone="destructive"
            disabled={busy}
            onClick={() => run("deactivate")}
          >
            {pending === "deactivate" ? <Spinner /> : <BanIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label="Blokdan chiqarish"
            tone="success"
            disabled={busy}
            onClick={() => run("activate")}
          >
            {pending === "activate" ? <Spinner /> : <UserCheckIcon />}
          </ActionButton>
        )
      ) : null}

      {canArchive && !isSelf ? (
        archived ? (
          <ActionButton
            label="Arxivdan tiklash"
            tone="success"
            disabled={busy}
            onClick={() => run("restore")}
          >
            {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
          </ActionButton>
        ) : (
          <ActionButton
            label="Arxivlash"
            tone="warning"
            disabled={busy}
            onClick={() => run("archive")}
          >
            {pending === "archive" ? <Spinner /> : <ArchiveIcon />}
          </ActionButton>
        )
      ) : null}
    </div>
  );
}
