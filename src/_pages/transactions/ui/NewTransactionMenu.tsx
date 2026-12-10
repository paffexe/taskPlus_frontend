"use client";

import { useState } from "react";
import {
  ArrowDownLeftIcon,
  ChevronDownIcon,
  HandCoinsIcon,
  PlusIcon,
  ReceiptTextIcon,
} from "lucide-react";
import type { EnteredType } from "@/entities/transaction";
import { TransactionFormDialog } from "@/features/manage-transaction";
import { hasPermission } from "@/shared/auth";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useTranslations } from "next-intl";

/** "Qoʻshish": income, an expense or a payout, whichever the user may enter. */
export function NewTransactionMenu({ permissions }: { permissions: readonly string[] }) {
  const t = useTranslations();
  // Kept while the dialog closes, so its text doesn't change on the way out.
  const [type, setType] = useState<EnteredType>("INCOME");
  const [open, setOpen] = useState(false);
  const canCreate = hasPermission(permissions, "transactions.create");
  const canPayOut = hasPermission(permissions, "transactions.payout");
  if (!canCreate && !canPayOut) return null;

  const start = (next: EnteredType) => {
    setType(next);
    setOpen(true);
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>
            <PlusIcon data-icon="inline-start" />
            {t("common.qoshish")}<ChevronDownIcon data-icon="inline-end" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {canCreate ? (
            <>
              <DropdownMenuItem onSelect={() => start("INCOME")}>
                <ArrowDownLeftIcon />
                {t("transactions.newTransactionMenu.kirim")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => start("EXPENSE")}>
                <ReceiptTextIcon />
                {t("common.xarajat")}
              </DropdownMenuItem>
            </>
          ) : null}
          {canPayOut ? (
            <DropdownMenuItem onSelect={() => start("PAYOUT")}>
              <HandCoinsIcon />
              {t("transactions.newTransactionMenu.xodimgaTolov")}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <TransactionFormDialog type={type} open={open} onOpenChange={setOpen} />
    </>
  );
}
