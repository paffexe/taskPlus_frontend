"use client";

import { useState } from "react";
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
import { useTranslations } from "next-intl";

type Confirmable = "archive" | "delete";

/** "Are you sure?" before archiving a planned payment or deleting it for good. */
export function ConfirmPlannedAction({
  title,
  action,
  onClose,
  onConfirm,
}: {
  /** "Birinchi toʻlov, CRM modul". */
  title: string;
  /** What is being confirmed; `null` = closed. */
  action: Confirmable | null;
  onClose: () => void;
  onConfirm: (action: Confirmable) => void;
}) {
  const t = useTranslations();
  // Keeps its text while the dialog fades out.
  const [shown, setShown] = useState<Confirmable>("archive");
  if (action && action !== shown) setShown(action);
  const deleting = shown === "delete";
  return (
    <AlertDialog open={action !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {deleting
              ? t("manageScheduledPayment.confirmPlannedAction.rejadagiTolovButunlayOchirilsinmi")
              : t("manageScheduledPayment.confirmPlannedAction.rejadagiTolovArxivlansinmi")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {deleting
              ? t("manageScheduledPayment.confirmPlannedAction.uningMuddatTarixiVa", { title })
              : t("manageScheduledPayment.confirmPlannedAction.jadvaldanYashiriladiUngaBoglangan", { title })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.bekorQilish")}</AlertDialogCancel>
          <AlertDialogAction
            variant={deleting ? "destructive" : "default"}
            onClick={() => onConfirm(shown)}
          >
            {deleting ? t("common.butunlayOchirish") : t("common.arxivlash")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
