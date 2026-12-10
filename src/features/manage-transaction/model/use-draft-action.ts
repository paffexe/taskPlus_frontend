"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { performDraftAction, type DraftAction } from "../api/transaction-mutations";
import { getTransactionError } from "./transaction-error";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

const doneMessages = (t: Translator): Record<DraftAction, string> => ({
  archive: t("manageTransaction.useDraftAction.archive"),
  restore: t("manageTransaction.useDraftAction.restore"),
  delete: t("manageTransaction.useDraftAction.delete"),
});

/** Archive / restore (undo from the toast) and permanent delete of a draft. */
export function useDraftAction(id: number) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<DraftAction | null>(null);

  /** True when it worked. */
  const run = async (action: DraftAction, { isUndo = false } = {}): Promise<boolean> => {
    setPending(action);
    try {
      await performDraftAction(queryClient, id, action);
      const undo: DraftAction | null =
        action === "archive" ? "restore" : action === "restore" ? "archive" : null;
      toast.success(isUndo ? t("common.amalBekorQilindi") : doneMessages(t)[action], {
        action:
          !isUndo && undo
            ? { label: t("common.qaytarish"), onClick: () => void run(undo, { isUndo: true }) }
            : undefined,
      });
      return true;
    } catch (error) {
      toast.error(getTransactionError(t, error));
      return false;
    } finally {
      setPending(null);
    }
  };

  return { pending, run };
}
