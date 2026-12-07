"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { performDraftAction, type DraftAction } from "../api/transaction-mutations";
import { getTransactionError } from "./transaction-error";

const doneMessages: Record<DraftAction, string> = {
  archive: "Qoralama arxivlandi",
  restore: "Qoralama tiklandi",
  delete: "Qoralama butunlay oʻchirildi",
};

/** Archive / restore (undo from the toast) and permanent delete of a draft. */
export function useDraftAction(id: number) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<DraftAction | null>(null);

  /** True when it worked. */
  const run = async (action: DraftAction, { isUndo = false } = {}): Promise<boolean> => {
    setPending(action);
    try {
      await performDraftAction(queryClient, id, action);
      const undo: DraftAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? "Amal bekor qilindi" : doneMessages[action], {
        action:
          !isUndo && undo
            ? { label: "Qaytarish", onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
      return true;
    } catch (error) {
      toast.error(getTransactionError(error));
      return false;
    } finally {
      setPending(null);
    }
  };

  return { pending, run };
}
