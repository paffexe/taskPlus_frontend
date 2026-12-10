"use client";

import { useState } from "react";
import Link from "next/link";
import { ArchiveIcon, PlusIcon, UsersRound } from "lucide-react";
import { hasPermission } from "@/shared/auth";
import { clientContactsRoute } from "@/shared/config";
import { Button } from "@/shared/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { ClientCard, ContactView } from "../api/clients";
import { ContactDialog } from "./ContactDialog";
import { ContactPerson, ContactRowActions, PhoneCell } from "./ContactRow";
import { useTranslations } from "next-intl";

type ClientContactsCardProps = { client: ClientCard; permissions: readonly string[] };

/**
 * The people to call at this client, from the card. Archived ones are on the contacts page,
 * which the "Arxivdagilar" link opens filtered to this company.
 */
export function ClientContactsCard({ client, permissions }: ClientContactsCardProps) {
  const t = useTranslations();
  const archivedClient = !!client.archivedAt;
  const canEdit = hasPermission(permissions, "clients.update") && !archivedClient;
  const canDelete = hasPermission(permissions, "clients.hard_delete");
  const [dialog, setDialog] = useState<{ open: boolean; contact: ContactView | null }>({
    open: false,
    contact: null,
  });
  const rows = client.contacts;
  const openDialog = (contact: ContactView | null) => setDialog({ open: true, contact });

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>{t("common.kontaktlar")}</CardTitle>
        <CardDescription>
          {archivedClient
            ? t("clients.clientContactsCard.mijozBilanBirgaArxivlanganlar")
            : t("clients.clientContactsCard.kimgaQongiroqQilishYoki")}
        </CardDescription>
        <CardAction className="flex flex-wrap items-center justify-end gap-2">
          {archivedClient ? null : (
            <Button variant="ghost" size="sm" asChild>
              <Link href={clientContactsRoute({ clientId: client.id, archived: true })}>
                <ArchiveIcon data-icon="inline-start" />
                {t("common.arxivdagilar")}
              </Link>
            </Button>
          )}
          {canEdit ? (
            <Button variant="outline" size="sm" onClick={() => openDialog(null)}>
              <PlusIcon data-icon="inline-start" />
              {t("common.kontaktQoshish")}
            </Button>
          ) : null}
        </CardAction>
      </CardHeader>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 border-t px-4 py-8 text-center text-sm text-muted-foreground">
          <UsersRound className="size-5" />
          <p>
            {archivedClient
              ? t("clients.clientContactsCard.mijozBilanBirgaArxivlangan")
              : t("clients.clientContactsCard.haliKontaktYoqBu")}
          </p>
          {canEdit ? (
            <Button variant="outline" size="sm" onClick={() => openDialog(null)}>
              <PlusIcon data-icon="inline-start" />
              {t("common.kontaktQoshish")}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="border-t">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-0 pl-4">{t("common.id")}</TableHead>
                <TableHead>{t("common.ismFamiliya")}</TableHead>
                <TableHead>{t("common.telefon")}</TableHead>
                <TableHead className="pr-4">
                  <span className="sr-only">{t("common.amallar")}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((contact) => (
                <TableRow key={contact.id} className="group">
                  <TableCell className="pl-4 text-muted-foreground tabular-nums">
                    {contact.id}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <ContactPerson contact={contact} />
                  </TableCell>
                  <TableCell>
                    <PhoneCell phone={contact.phone} />
                  </TableCell>
                  <TableCell className="w-0 pr-4">
                    {canEdit ? (
                      <ContactRowActions
                        contact={contact}
                        canDelete={canDelete}
                        onEdit={() => openDialog(contact)}
                      />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {canEdit ? (
        <ContactDialog
          client={{ id: client.id, name: client.name }}
          contact={dialog.contact}
          open={dialog.open}
          onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        />
      ) : null}
    </Card>
  );
}

