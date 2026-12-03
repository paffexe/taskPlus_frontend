"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArchiveIcon, ArchiveRestoreIcon, CopyIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { getInitials } from "@/shared/lib/get-initials";
import { formatPhone } from "@/shared/lib/phone";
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
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { IconActionButton as ActionButton } from "@/shared/ui/icon-action-button";
import { Spinner } from "@/shared/ui/spinner";
import { performContactAction, type ContactAction } from "../api/client-mutations";
import type { ContactView } from "../api/clients";
import { getClientActionError } from "../model/client-error";

/**
 * Initials, name and the Telegram username as a link. `badge` goes next to the name,
 * `children` under it.
 */
export function ContactPerson({
  contact,
  badge,
  children,
}: {
  contact: ContactView;
  badge?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="hidden sm:flex">
        <AvatarFallback>{getInitials(contact.fullName)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{contact.fullName}</span>
          {badge}
        </div>
        {contact.telegramUsername ? (
          <a
            href={`https://t.me/${contact.telegramUsername}`}
            target="_blank"
            rel="noreferrer"
            className="truncate text-xs text-info underline-offset-4 hover:underline"
          >
            @{contact.telegramUsername}
          </a>
        ) : (
          <span className="text-xs text-muted-foreground">Telegram yoʻq</span>
        )}
        {children}
      </div>
    </div>
  );
}

/** A number you can tap to call, with a copy button. */
export function PhoneCell({ phone }: { phone: string }) {
  const copy = () =>
    navigator.clipboard
      .writeText(phone)
      .then(() => toast.success("Raqam nusxalandi", { description: formatPhone(phone) }))
      .catch(() => toast.error("Nusxalab boʻlmadi"));
  return (
    <span className="inline-flex items-center gap-0.5 whitespace-nowrap tabular-nums">
      <a href={`tel:${phone}`} className="underline-offset-4 hover:underline">
        {formatPhone(phone)}
      </a>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Raqamni nusxalash"
        className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        onClick={copy}
      >
        <CopyIcon />
      </Button>
    </span>
  );
}

const doneMessages: Record<ContactAction, string> = {
  archive: "Kontakt arxivlandi",
  restore: "Kontakt arxivdan tiklandi",
  delete: "Kontakt butunlay oʻchirildi",
};

/** Edit; archive / restore (undo from the toast); delete an archived contact for good. */
export function ContactRowActions({
  contact,
  canDelete,
  restoreLockedReason,
  onEdit,
}: {
  contact: ContactView;
  /** `clients.hard_delete`. */
  canDelete: boolean;
  /** Why an archived contact can't be restored yet (its company is archived). */
  restoreLockedReason?: string | null;
  onEdit: () => void;
}) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<ContactAction | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const archived = !!contact.archivedAt;

  const run = async (action: ContactAction, { isUndo = false } = {}) => {
    setPending(action);
    try {
      await performContactAction(queryClient, contact.id, action);
      const undo: ContactAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? "Amal bekor qilindi" : doneMessages[action], {
        description: contact.fullName,
        action:
          !isUndo && undo
            ? { label: "Qaytarish", onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
    } catch (error) {
      toast.error(getClientActionError(error), { description: contact.fullName });
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;

  if (!archived) {
    return (
      <div className="flex items-center justify-end gap-0.5">
        <ActionButton label="Tahrirlash" tone="info" disabled={busy} onClick={onEdit}>
          <PencilIcon />
        </ActionButton>
        <ActionButton
          label="Arxivlash"
          tone="warning"
          disabled={busy}
          onClick={() => run("archive")}
        >
          {pending === "archive" ? <Spinner /> : <ArchiveIcon />}
        </ActionButton>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end gap-0.5">
      <ActionButton
        label="Arxivdan tiklash"
        tone="success"
        disabled={busy}
        lockedReason={restoreLockedReason}
        onClick={() => run("restore")}
      >
        {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
      </ActionButton>
      {canDelete ? (
        <ActionButton
          label="Butunlay oʻchirish"
          tone="destructive"
          disabled={busy}
          onClick={() => setConfirmDelete(true)}
        >
          {pending === "delete" ? <Spinner /> : <Trash2Icon />}
        </ActionButton>
      ) : null}
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{contact.fullName} butunlay oʻchirilsinmi?</AlertDialogTitle>
            <AlertDialogDescription>Buni ortga qaytarib boʻlmaydi.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void run("delete")}>
              Butunlay oʻchirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
