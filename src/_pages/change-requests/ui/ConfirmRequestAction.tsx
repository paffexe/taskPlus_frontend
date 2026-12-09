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

type Confirmable = "archive" | "delete";

/** "Are you sure?" before archiving a request or deleting it for good. */
export function ConfirmRequestAction({
  title,
  action,
  onClose,
  onConfirm,
}: {
  /** The request's title. */
  title: string;
  /** What is being confirmed; `null` = closed. */
  action: Confirmable | null;
  onClose: () => void;
  onConfirm: (action: Confirmable) => void;
}) {
  // Keeps its text while the dialog fades out.
  const [shown, setShown] = useState<Confirmable>("archive");
  if (action && action !== shown) setShown(action);
  const deleting = shown === "delete";
  return (
    <AlertDialog open={action !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {deleting ? "Soʻrov butunlay oʻchirilsinmi?" : "Soʻrov arxivlansinmi?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {deleting
              ? `“${title}” va uning tarixi oʻchiriladi. Buni ortga qaytarib boʻlmaydi.`
              : `“${title}” roʻyxatdan yashiriladi va oʻzgartirib boʻlmaydi; keyin arxivdan tiklash mumkin.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
          <AlertDialogAction
            variant={deleting ? "destructive" : "default"}
            onClick={() => onConfirm(shown)}
          >
            {deleting ? "Butunlay oʻchirish" : "Arxivlash"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
