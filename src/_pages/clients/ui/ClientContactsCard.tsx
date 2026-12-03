"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CopyIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { hasPermission } from "@/shared/auth";
import { cn } from "@/shared/lib/cn";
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
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { IconActionButton as ActionButton } from "@/shared/ui/icon-action-button";
import { ListPagination } from "@/shared/ui/list-pagination";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { performContactAction, type ContactAction } from "../api/client-mutations";
import {
  CONTACTS_PAGE_SIZE,
  clientsQueries,
  type ClientCard,
  type ContactView,
} from "../api/clients";
import { getClientActionError } from "../model/client-error";
import { ContactDialog } from "./ContactDialog";

type Tab = "active" | "archived";

type ClientContactsCardProps = { client: ClientCard; permissions: readonly string[] };

/** The people to call at this client: current ones from the card, archived ones by page. */
export function ClientContactsCard({ client, permissions }: ClientContactsCardProps) {
  const archivedClient = !!client.archivedAt;
  const canEdit = hasPermission(permissions, "clients.update") && !archivedClient;
  const canDelete = hasPermission(permissions, "clients.hard_delete");
  const [tab, setTab] = useState<Tab>("active");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{ open: boolean; contact: ContactView | null }>({
    open: false,
    contact: null,
  });

  const showArchived = tab === "archived" && !archivedClient;
  const archived = useQuery({
    ...clientsQueries.contacts(client.id, "true", page),
    enabled: showArchived,
  });
  // The last archived contact on a page went away (restored) → previous page.
  const lastPage = archived.data
    ? Math.max(1, Math.ceil(archived.data.total / CONTACTS_PAGE_SIZE))
    : null;
  if (showArchived && lastPage && page > lastPage && !archived.isPlaceholderData) setPage(lastPage);

  const rows = showArchived ? archived.data?.items : client.contacts;
  const openDialog = (contact: ContactView | null) => setDialog({ open: true, contact });

  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-4">
        <CardTitle>Kontaktlar</CardTitle>
        <CardDescription>
          {archivedClient
            ? "Mijoz bilan birga arxivlanganlar"
            : "Kimga qoʻngʻiroq qilish yoki yozish"}
        </CardDescription>
        {archivedClient ? null : (
          <CardAction className="flex flex-wrap items-center justify-end gap-2">
            <Tabs
              value={tab}
              onValueChange={(value) => {
                setTab(value as Tab);
                setPage(1);
              }}
            >
              <TabsList>
                <TabsTrigger value="active">Joriy {client.contacts.length}</TabsTrigger>
                <TabsTrigger value="archived">Arxiv</TabsTrigger>
              </TabsList>
            </Tabs>
            {canEdit ? (
              <Button variant="outline" size="sm" onClick={() => openDialog(null)}>
                <PlusIcon data-icon="inline-start" />
                Kontakt qoʻshish
              </Button>
            ) : null}
          </CardAction>
        )}
      </CardHeader>

      {showArchived && archived.isError && !archived.data ? (
        <div className="flex flex-col items-center gap-3 border-t px-4 py-8 text-center text-sm text-muted-foreground">
          <p>{getClientActionError(archived.error)}</p>
          <Button
            size="sm"
            variant="outline"
            disabled={archived.isFetching}
            onClick={() => archived.refetch()}
          >
            Qayta urinish
          </Button>
        </div>
      ) : !rows ? (
        <div className="flex flex-col gap-3 border-t p-4" aria-busy>
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 border-t px-4 py-8 text-center text-sm text-muted-foreground">
          <UsersRound className="size-5" />
          <p>
            {showArchived
              ? "Arxivda kontakt yoʻq."
              : archivedClient
                ? "Mijoz bilan birga arxivlangan kontakt yoʻq."
                : "Hali kontakt yoʻq. Bu yerda kimga murojaat qilishni qoʻshing."}
          </p>
          {canEdit && !showArchived ? (
            <Button variant="outline" size="sm" onClick={() => openDialog(null)}>
              <PlusIcon data-icon="inline-start" />
              Kontakt qoʻshish
            </Button>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            "border-t transition-opacity",
            showArchived && archived.isPlaceholderData && "opacity-60",
          )}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-0 pl-4">ID</TableHead>
                <TableHead>Ism-familiya</TableHead>
                <TableHead>Telefon</TableHead>
                <TableHead className="pr-4">
                  <span className="sr-only">Amallar</span>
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
                    <div className="flex items-center gap-3">
                      <Avatar className="hidden sm:flex">
                        <AvatarFallback>{getInitials(contact.fullName)}</AvatarFallback>
                      </Avatar>
                      <div className="flex min-w-0 flex-col">
                        <span className="font-medium">{contact.fullName}</span>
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
                      </div>
                    </div>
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

      {showArchived && archived.data && archived.data.total > CONTACTS_PAGE_SIZE ? (
        <div className="border-t px-4 py-3">
          <ListPagination
            page={page}
            pageSize={CONTACTS_PAGE_SIZE}
            total={archived.data.total}
            isUpdating={archived.isPlaceholderData}
            onPageChange={setPage}
          />
        </div>
      ) : null}

      {canEdit ? (
        <ContactDialog
          clientId={client.id}
          clientName={client.name}
          contact={dialog.contact}
          open={dialog.open}
          onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        />
      ) : null}
    </Card>
  );
}

/** A number you can tap to call, with a copy button. */
function PhoneCell({ phone }: { phone: string }) {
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
function ContactRowActions({
  contact,
  canDelete,
  onEdit,
}: {
  contact: ContactView;
  /** `clients.hard_delete`. */
  canDelete: boolean;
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
