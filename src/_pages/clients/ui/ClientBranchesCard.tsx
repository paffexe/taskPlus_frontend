"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRightIcon, PlusIcon, Store } from "lucide-react";
import { hasPermission } from "@/shared/auth";
import { clientRoute, routes } from "@/shared/config";
import { Button } from "@/shared/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import type { ClientCard } from "../api/clients";
import { branchesQuery } from "../model/client-filters";
import { ClientFormDialog } from "./ClientFormDialog";
import { useTranslations } from "next-intl";

type ClientBranchesCardProps = { client: ClientCard; permissions: readonly string[] };

/** A head company's active branches; each is a client card of its own. */
export function ClientBranchesCard({ client, permissions }: ClientBranchesCardProps) {
  const t = useTranslations();
  const [adding, setAdding] = useState(false);
  const canAdd = hasPermission(permissions, "clients.create") && !client.archivedAt;
  const { branches } = client;

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>{t("common.filiallar")}</CardTitle>
        <CardDescription>
          {branches.length ? t("clients.clientBranchesCard.harBiriningOzKontaktlari") : t("clients.clientBranchesCard.kompaniyaningBoshqaManzillari")}
        </CardDescription>
        {canAdd ? (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
              <PlusIcon data-icon="inline-start" />
              {t("clients.clientBranchesCard.filialQoshish")}
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>

      {branches.length === 0 ? (
        <p className="border-t px-4 py-8 text-center text-sm text-muted-foreground">{t("clients.clientBranchesCard.filialYoq")}</p>
      ) : (
        <ul className="border-t">
          {branches.map((branch) => (
            <li key={branch.id} className="border-b last:border-b-0">
              <Link
                href={clientRoute(branch.id)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm outline-none hover:bg-muted/50 focus-visible:bg-muted/50"
              >
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-dashed text-muted-foreground"
                >
                  <Store className="size-4" />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{branch.name}</span>
                <span className="text-muted-foreground tabular-nums">
                  {branch.contactsCount ? t("clients.clientBranchesCard.taKontakt", { contactsCount: branch.contactsCount }) : t("common.kontaktYoq")}
                </span>
                <ChevronRightIcon className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t px-4 py-3 text-sm text-muted-foreground">
        <Link
          href={`${routes.clients}?${branchesQuery(client.id, "true")}`}
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          {t("clients.clientBranchesCard.arxivdagiFiliallar")}
        </Link>
      </div>

      {canAdd ? (
        <ClientFormDialog
          mode="create"
          parent={{ id: client.id, name: client.name, manager: client.manager }}
          open={adding}
          onOpenChange={setAdding}
          // Stay on the company: the new branch shows up in this list.
          onCreated={() => undefined}
        />
      ) : null}
    </Card>
  );
}
