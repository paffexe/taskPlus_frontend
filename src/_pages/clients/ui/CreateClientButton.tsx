"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { Button } from "@/shared/ui/button";
import { ClientFormDialog } from "./ClientFormDialog";
import { useTranslations } from "next-intl";

/** "Yangi mijoz" with its modal; shown only with `clients.create`. */
export function CreateClientButton() {
  const t = useTranslations();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  if (!hasPermission(user?.permissions ?? [], "clients.create")) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon data-icon="inline-start" />
        {t("clients.createClientButton.yangiMijoz")}
      </Button>
      <ClientFormDialog mode="create" open={open} onOpenChange={setOpen} />
    </>
  );
}
