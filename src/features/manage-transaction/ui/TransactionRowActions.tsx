"use client";

import { useState } from "react";
import { ArchiveIcon, ArchiveRestoreIcon, CheckIcon, Trash2Icon } from "lucide-react";
import { transactionAccess, type TransactionListItem } from "@/entities/transaction";
import { Button } from "@/shared/ui/button";
import { IconActionButton } from "@/shared/ui/icon-action-button";
import { Spinner } from "@/shared/ui/spinner";
import { useDraftAction } from "../model/use-draft-action";
import { ApproveDialog } from "./ApproveDialog";
import { DeleteDraftDialog } from "./DeleteDraftDialog";
import { useTranslations } from "next-intl";

/** Row buttons of a draft: approve, archive / restore, delete. Approved rows have none. */
export function TransactionRowActions({
  transaction,
  permissions,
}: {
  transaction: TransactionListItem;
  permissions: readonly string[];
}) {
  const t = useTranslations();
  const access = transactionAccess(transaction, permissions);
  const { pending, run } = useDraftAction(transaction.id);
  const [approving, setApproving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = pending !== null;

  return (
    // Above the row's stretched link, so these buttons get the clicks.
    <div className="relative z-10 flex items-center justify-end gap-0.5">
      {access.canApprove ? (
        <>
          {/* Only the icon on a phone. */}
          <Button
            variant="outline"
            size="sm"
            className="max-sm:size-7 max-sm:p-0!"
            disabled={busy}
            onClick={() => setApproving(true)}
          >
            <CheckIcon data-icon="inline-start" />
            <span className="max-sm:sr-only">{t("common.tasdiqlash")}</span>
          </Button>
          <ApproveDialog transaction={transaction} open={approving} onOpenChange={setApproving} />
        </>
      ) : null}
      {access.canArchive ? (
        <IconActionButton
          label={t("common.arxivlash")}
          tone="warning"
          disabled={busy}
          onClick={() => void run("archive")}
        >
          {pending === "archive" ? <Spinner /> : <ArchiveIcon />}
        </IconActionButton>
      ) : null}
      {access.canRestore ? (
        <IconActionButton
          label={t("common.arxivdanTiklash")}
          tone="success"
          disabled={busy}
          onClick={() => void run("restore")}
        >
          {pending === "restore" ? <Spinner /> : <ArchiveRestoreIcon />}
        </IconActionButton>
      ) : null}
      {access.canDelete ? (
        <>
          <IconActionButton
            label={t("common.butunlayOchirish")}
            tone="destructive"
            disabled={busy}
            onClick={() => setDeleting(true)}
          >
            {pending === "delete" ? <Spinner /> : <Trash2Icon />}
          </IconActionButton>
          <DeleteDraftDialog
            open={deleting}
            onOpenChange={setDeleting}
            onConfirm={() => void run("delete")}
          />
        </>
      ) : null}
    </div>
  );
}
