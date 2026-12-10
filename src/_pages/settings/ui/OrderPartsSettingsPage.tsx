"use client";

import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Archive,
  ArchiveIcon,
  ArchiveRestoreIcon,
  CircleAlert,
  Layers,
  PencilIcon,
  PlusIcon,
  ShieldX,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { orderQueries, type OrderPart } from "@/entities/order";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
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
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { IconActionButton as ActionButton } from "@/shared/ui/icon-action-button";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useOrderPartChange, type PartChange } from "../api/order-parts";
import { PART_NAME_MAX_LENGTH, getPartError } from "../model/part-error";
import { useTranslations } from "next-intl";

type View = "active" | "archived";

/** What the name dialog is for. */
type NameTarget = { mode: "create" } | { mode: "rename"; part: OrderPart };

/**
 * Settings → order parts (handoff §10): what a person can do on an order's team, such as
 * Backend or Frontend.
 */
export function OrderPartsSettingsPage() {
  const t = useTranslations();
  const { user } = useSession();
  const [view, setView] = useState<View>("active");
  const [dialog, setDialog] = useState<NameTarget | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  if (!user) return null;

  const canManage = hasPermission(user.permissions, "orders.manage_parts");
  const canDelete = hasPermission(user.permissions, "orders.hard_delete");
  if (!canManage) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
          <EmptyDescription>{t("settings.orderPartsSettingsPage.buyurtmaQismlariniBoshqarishUchun")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const openDialog = (target: NameTarget) => {
    setDialog(target);
    setDialogOpen(true);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* No page title: the sidebar already names the page. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={view} onValueChange={(value) => setView(value as View)}>
          <TabsList>
            <TabsTrigger value="active">{t("common.faol")}</TabsTrigger>
            <TabsTrigger value="archived">
              <Archive />
              {t("common.arxiv")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Button onClick={() => openDialog({ mode: "create" })}>
          <PlusIcon data-icon="inline-start" />
          {t("settings.orderPartsSettingsPage.yangiQism")}
        </Button>
      </div>
      <PartsTable
        view={view}
        canDelete={canDelete}
        onRename={(part) => openDialog({ mode: "rename", part })}
      />
      {dialog ? <NameDialog target={dialog} open={dialogOpen} onOpenChange={setDialogOpen} /> : null}
    </div>
  );
}

function PartsTable({
  view,
  canDelete,
  onRename,
}: {
  view: View;
  canDelete: boolean;
  onRename: (part: OrderPart) => void;
}) {
  const t = useTranslations();
  const parts = useQuery(orderQueries.parts(view === "active" ? "false" : "true"));
  const change = useOrderPartChange();
  const [deleting, setDeleting] = useState<OrderPart | null>(null);
  const active = view === "active";

  if (parts.isPending) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border p-4" aria-busy>
        {Array.from({ length: 3 }, (_, row) => (
          <Skeleton key={row} className="h-8 w-full" />
        ))}
      </div>
    );
  }
  if (parts.isError) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>{t("settings.partsTable.qismlarniYuklabBolmadi")}</AlertTitle>
        <AlertDescription>{getPartError(t, parts.error)}</AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={() => parts.refetch()}>
            {t("common.qaytaUrinish")}
          </Button>
        </AlertAction>
      </Alert>
    );
  }
  const rows = parts.data;
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">{active ? <Layers /> : <Archive />}</EmptyMedia>
          <EmptyTitle>{active ? t("settings.partsTable.qismlarYoq") : t("common.arxivBosh")}</EmptyTitle>
          <EmptyDescription>
            {active
              ? t("settings.partsTable.buyurtmaJamoasidaKimNima")
              : t("settings.partsTable.arxivlanganQismlarShuYerda")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const run = (next: PartChange, done: string) =>
    change.mutate(next, {
      onSuccess: () => toast.success(done),
      onError: (error) => toast.error(getPartError(t, error)),
    });
  const busyId =
    change.isPending && change.variables && "id" in change.variables ? change.variables.id : null;
  const busy = (id: number, kind: PartChange["kind"]) =>
    busyId === id && change.variables?.kind === kind;

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("settings.partsTable.qism")}</TableHead>
            <TableHead>
              <span className="sr-only">{t("common.amallar")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((part) => (
            <TableRow key={part.id}>
              <TableCell className="font-medium whitespace-normal">{part.name}</TableCell>
              <TableCell className="w-0">
                <div className="flex items-center justify-end gap-0.5">
                  {active ? (
                    <>
                      <ActionButton
                        label={t("common.nominiOzgartirish")}
                        tone="info"
                        disabled={change.isPending}
                        onClick={() => onRename(part)}
                      >
                        <PencilIcon />
                      </ActionButton>
                      <ActionButton
                        label={t("common.arxivlash")}
                        tone="warning"
                        disabled={change.isPending}
                        onClick={() =>
                          run({ kind: "archive", id: part.id }, t("settings.partsTable.qismArxivlandi"))
                        }
                      >
                        {busy(part.id, "archive") ? <Spinner /> : <ArchiveIcon />}
                      </ActionButton>
                    </>
                  ) : (
                    <>
                      <ActionButton
                        label={t("common.arxivdanTiklash")}
                        tone="success"
                        disabled={change.isPending}
                        onClick={() =>
                          run({ kind: "restore", id: part.id }, t("settings.partsTable.qismTiklandi"))
                        }
                      >
                        {busy(part.id, "restore") ? <Spinner /> : <ArchiveRestoreIcon />}
                      </ActionButton>
                      {canDelete ? (
                        <ActionButton
                          label={t("common.butunlayOchirish")}
                          tone="destructive"
                          disabled={change.isPending}
                          onClick={() => setDeleting(part)}
                        >
                          {busy(part.id, "delete") ? <Spinner /> : <Trash2Icon />}
                        </ActionButton>
                      ) : null}
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="border-t px-4 py-3 text-sm text-muted-foreground">
        {active
          ? t("settings.partsTable.arxivlanganQismUniOlgan")
          : t("settings.partsTable.butunlayFaqatXatoQoshilgan")}
      </p>
      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("settings.partsTable.butunlayOchirilsinmi", { name: deleting?.name ?? "" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("settings.partsTable.qismRoyxatdanOchiriladiBuni")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.bekorQilish")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                deleting &&
                run({ kind: "delete", id: deleting.id }, t("settings.partsTable.qismButunlayOchirildi"))
              }
            >
              {t("common.butunlayOchirish")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** "Yangi qism" / rename. */
function NameDialog({
  target,
  open,
  onOpenChange,
}: {
  target: NameTarget;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const formKey = useOpenCount(open);
  const change = useOrderPartChange();
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !change.isPending) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-sm">
        <NameForm key={formKey} target={target} change={change} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function NameForm({
  target,
  change,
  onDone,
}: {
  target: NameTarget;
  change: ReturnType<typeof useOrderPartChange>;
  onDone: () => void;
}) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const inputId = useId();
  const initial = target.mode === "rename" ? target.part.name : "";
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim().replace(/\s+/g, " ");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmed) return setError(t("common.nominiKiriting"));
    if (target.mode === "rename" && trimmed === target.part.name) return onDone();
    setError(null);
    change.mutate(
      target.mode === "create"
        ? { kind: "create", name: trimmed }
        : { kind: "rename", id: target.part.id, name: trimmed },
      {
        onSuccess: () => {
          toast.success(target.mode === "create" ? t("settings.nameForm.qismQoshildi") : t("settings.nameForm.qismNomiOzgardi"));
          onDone();
        },
        onError: (failure) => setError(getPartError(t, failure)),
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{target.mode === "create" ? t("settings.nameForm.yangiQism") : t("settings.nameForm.qismNomi")}</DialogTitle>
        <DialogDescription>
          {target.mode === "create"
            ? t("settings.nameForm.jamoadaKimNimaQilishi")
            : t("settings.nameForm.yangiNomBuQismni")}
        </DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!error} data-disabled={change.isPending}>
            <FieldLabel htmlFor={inputId}>{t("common.nomi")}</FieldLabel>
            <Input
              id={inputId}
              autoFocus
              autoComplete="off"
              maxLength={PART_NAME_MAX_LENGTH}
              placeholder={t("settings.nameForm.masalanBackend")}
              disabled={change.isPending}
              aria-invalid={!!error}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {error ? <FieldError>{error}</FieldError> : null}
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={change.isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={change.isPending}>
          {change.isPending ? <Spinner data-icon="inline-start" /> : null}
          {target.mode === "create" ? t("common.qoshish") : t("common.saqlash")}
        </Button>
      </DialogFooter>
    </>
  );
}
