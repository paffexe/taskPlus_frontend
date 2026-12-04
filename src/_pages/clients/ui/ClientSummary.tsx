"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  Building2,
  PencilIcon,
  RefreshCwIcon,
  Store,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { ManagerName } from "@/entities/manager";
import { hasPermission } from "@/shared/auth";
import { clientRoute, routes } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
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
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { Spinner } from "@/shared/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useClientAction, type ClientAction } from "../api/client-mutations";
import type { ClientCard } from "../api/clients";
import { getClientActionError } from "../model/client-error";
import { ClientFormDialog } from "./ClientFormDialog";
import { ClientManagerDialog } from "./ClientManagerDialog";

const doneMessages: Record<ClientAction, string> = {
  archive: "Mijoz arxivlandi",
  restore: "Mijoz arxivdan tiklandi",
  delete: "Mijoz butunlay oʻchirildi",
};

type ClientSummaryProps = { client: ClientCard; permissions: readonly string[] };

/** Who the client is at a glance, with edit / archive / delete underneath. */
export function ClientSummary({ client, permissions }: ClientSummaryProps) {
  const Icon = client.parent ? Store : Building2;
  const archived = !!client.archivedAt;

  return (
    <Card>
      <CardHeader className="flex flex-col items-center gap-3 text-center">
        <span
          aria-hidden
          className={cn(
            "flex size-18 items-center justify-center rounded-2xl text-muted-foreground",
            client.parent ? "border-[1.5px] border-dashed" : "bg-muted",
          )}
        >
          <Icon className="size-8" />
        </span>
        <div className="text-lg font-semibold">{client.name}</div>
        <div className="flex flex-wrap justify-center gap-2">
          <Badge variant="secondary">{client.parent ? "Filial" : "Bosh kompaniya"}</Badge>
          {archived ? (
            <Badge variant="secondary">
              <ArchiveIcon data-icon="inline-start" />
              Arxivda
            </Badge>
          ) : null}
        </div>
      </CardHeader>
      <Separator />
      <CardContent>
        <dl className="flex flex-col gap-3 text-sm">
          <DetailRow label="Mijoz ID">{client.id}</DetailRow>
          {client.parent ? (
            <DetailRow label="Bosh kompaniya">
              <Link
                href={clientRoute(client.parent.id)}
                className="underline-offset-4 hover:underline"
              >
                {client.parent.name}
              </Link>
            </DetailRow>
          ) : (
            <DetailRow label="Filiallar">{client.branches.length}</DetailRow>
          )}
          <DetailRow label="Kontaktlar">{client.contacts.length}</DetailRow>
          <DetailRow label="Qoʻshilgan">{formatDate(client.createdAt)}</DetailRow>
          <DetailRow label="Oʻzgartirilgan">{formatDate(client.updatedAt)}</DetailRow>
          {client.archivedAt ? (
            <DetailRow label="Arxivlangan">{formatDate(client.archivedAt)}</DetailRow>
          ) : null}
        </dl>
      </CardContent>
      <Separator />
      <ManagerSection client={client} permissions={permissions} />
      {client.note ? (
        <>
          <Separator />
          <CardContent className="flex flex-col gap-1 text-sm">
            <div className="font-medium">Izoh</div>
            <p className="whitespace-pre-line text-muted-foreground">{client.note}</p>
          </CardContent>
        </>
      ) : null}
      <SummaryActions client={client} permissions={permissions} />
    </Card>
  );
}

function SummaryActions({ client, permissions }: ClientSummaryProps) {
  const router = useRouter();
  const action = useClientAction(client.id);
  const [editing, setEditing] = useState(false);
  const archived = !!client.archivedAt;
  const canUpdate = hasPermission(permissions, "clients.update") && !archived;
  const canArchive = hasPermission(permissions, "clients.archive") && !archived;
  const canDelete = hasPermission(permissions, "clients.hard_delete") && archived;
  if (!canUpdate && !canArchive && !canDelete) return null;

  const run = (kind: ClientAction) =>
    action.mutate(kind, {
      onSuccess: () => {
        toast.success(doneMessages[kind], { description: client.name });
        if (kind === "delete") {
          router.replace(client.parent ? clientRoute(client.parent.id) : routes.clients);
        }
      },
      onError: (error) => toast.error(getClientActionError(error), { description: client.name }),
    });

  const hasBranches = client.branches.length > 0;
  const pending = action.isPending ? action.variables : null;

  return (
    <>
      <CardFooter className="flex-wrap gap-2">
        {canUpdate ? (
          <>
            <Button variant="outline" className="flex-1" onClick={() => setEditing(true)}>
              <PencilIcon data-icon="inline-start" />
              Tahrirlash
            </Button>
            <ClientFormDialog
              mode="edit"
              client={{ ...client, branchesCount: client.branches.length }}
              open={editing}
              onOpenChange={setEditing}
            />
          </>
        ) : null}
        {canArchive ? (
          <ConfirmButton
            label="Arxivlash"
            icon={
              pending === "archive" ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <ArchiveIcon data-icon="inline-start" />
              )
            }
            disabled={action.isPending}
            lockedReason={hasBranches ? "Avval kompaniyaning filiallarini arxivlang" : null}
            title={`${client.name} arxivlansinmi?`}
            description={`${
              client.contacts.length
                ? `Uning ${client.contacts.length} ta kontakti ham arxivga oʻtadi. `
                : ""
            }Mijoz roʻyxatdan yashiriladi, keyin arxivdan tiklash mumkin.`}
            confirmLabel="Arxivlash"
            onConfirm={() => run("archive")}
          />
        ) : null}
        {canDelete ? (
          <ConfirmButton
            label="Butunlay oʻchirish"
            destructive
            icon={
              pending === "delete" ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Trash2Icon data-icon="inline-start" />
              )
            }
            disabled={action.isPending}
            lockedReason={null}
            title={`${client.name} butunlay oʻchirilsinmi?`}
            description="Mijoz, uning barcha kontaktlari va menejer tarixi oʻchiriladi. Loyihalari boʻlsa, avval ularni oʻchirish kerak. Buni ortga qaytarib boʻlmaydi."
            confirmLabel="Butunlay oʻchirish"
            onConfirm={() => run("delete")}
          />
        ) : null}
      </CardFooter>
    </>
  );
}

/** The responsible manager, and "Almashtirish" (`clients.update`, not while archived). */
function ManagerSection({ client, permissions }: ClientSummaryProps) {
  const [open, setOpen] = useState(false);
  const canChange = hasPermission(permissions, "clients.update") && !client.archivedAt;
  const { manager } = client;

  return (
    <CardContent className="flex flex-col gap-2 text-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="font-medium">Masʼul menejer</div>
        {canChange ? (
          <Button variant="ghost" size="xs" onClick={() => setOpen(true)}>
            <RefreshCwIcon data-icon="inline-start" />
            {manager ? "Almashtirish" : "Tayinlash"}
          </Button>
        ) : null}
      </div>
      <ManagerName manager={manager} emptyText="Tayinlanmagan" />
      {manager && !manager.active ? (
        <p className="text-xs text-muted-foreground">
          Bu xodim endi ishlamaydi. Mijozga yangi menejer tayinlang.
        </p>
      ) : null}
      {canChange ? (
        <ClientManagerDialog
          client={client}
          canMoveProjects={hasPermission(permissions, "projects.update")}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </CardContent>
  );
}

/** "Tiklash" in the archived-client banner (`clients.archive`). */
export function ClientRestoreButton({ client, permissions }: ClientSummaryProps) {
  const action = useClientAction(client.id);
  if (!hasPermission(permissions, "clients.archive")) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={action.isPending}
      onClick={() =>
        action.mutate("restore", {
          onSuccess: () => toast.success(doneMessages.restore, { description: client.name }),
          onError: (error) =>
            toast.error(getClientActionError(error), { description: client.name }),
        })
      }
    >
      {action.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <ArchiveRestoreIcon data-icon="inline-start" />
      )}
      Tiklash
    </Button>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}

function ConfirmButton({
  label,
  icon,
  destructive = false,
  disabled,
  lockedReason,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  label: string;
  icon: ReactNode;
  destructive?: boolean;
  disabled: boolean;
  /** Why the action can't be done now; the button says so on hover instead of opening. */
  lockedReason: string | null;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  const button = (
    <Button
      variant={destructive ? "destructive" : "outline"}
      // A locked button stays hoverable (not `disabled`) so its tooltip can say why.
      className={cn("flex-1", lockedReason && "cursor-not-allowed opacity-50")}
      disabled={disabled}
      aria-disabled={lockedReason ? true : undefined}
      onClick={lockedReason ? undefined : () => setOpen(true)}
    >
      {icon}
      {label}
    </Button>
  );

  return (
    <>
      {lockedReason ? (
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent>{lockedReason}</TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              variant={destructive ? "destructive" : "default"}
              onClick={onConfirm}
            >
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
