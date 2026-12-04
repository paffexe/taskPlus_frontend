"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Archive,
  ArchiveIcon,
  ArchiveRestoreIcon,
  CircleAlert,
  PencilIcon,
  PlusIcon,
  ShieldX,
  Tags,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { serviceQueries, type ServiceCategory } from "@/entities/service";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { routes } from "@/shared/config";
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
import { useCategoryChange, type CategoryChange } from "../api/service-categories";
import { CATEGORY_NAME_MAX_LENGTH, getCategoryError } from "../model/category-error";

type View = "active" | "archived";

/** What the name dialog is for. */
type NameTarget = { mode: "create" } | { mode: "rename"; category: ServiceCategory };

/** /services?category=3: the services of one category. */
function servicesOf(categoryId: number) {
  return `${routes.services}?${new URLSearchParams({ category: String(categoryId) })}`;
}

/**
 * Settings → service categories (handoff §9): the company's own list, by name. Every service
 * belongs to one.
 */
export function ServiceCategoriesSettingsPage() {
  const { user } = useSession();
  const [view, setView] = useState<View>("active");
  const [dialog, setDialog] = useState<NameTarget | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  if (!user) return null;

  const canRead = hasPermission(user.permissions, "services.read");
  const canManage = hasPermission(user.permissions, "services.manage_categories");
  const canDelete = hasPermission(user.permissions, "services.hard_delete");
  if (!canRead) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>Ruxsat yoʻq</EmptyTitle>
          <EmptyDescription>Xizmat kategoriyalarini koʻrish uchun ruxsatingiz yoʻq.</EmptyDescription>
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
            <TabsTrigger value="active">Faol</TabsTrigger>
            <TabsTrigger value="archived">
              <Archive />
              Arxiv
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {canManage ? (
          <Button onClick={() => openDialog({ mode: "create" })}>
            <PlusIcon data-icon="inline-start" />
            Yangi kategoriya
          </Button>
        ) : null}
      </div>
      <CategoriesTable
        view={view}
        canManage={canManage}
        canDelete={canDelete}
        onRename={(category) => openDialog({ mode: "rename", category })}
      />
      {canManage && dialog ? (
        <NameDialog target={dialog} open={dialogOpen} onOpenChange={setDialogOpen} />
      ) : null}
    </div>
  );
}

function CategoriesTable({
  view,
  canManage,
  canDelete,
  onRename,
}: {
  view: View;
  canManage: boolean;
  canDelete: boolean;
  onRename: (category: ServiceCategory) => void;
}) {
  const categories = useQuery(serviceQueries.categories(view === "active" ? "false" : "true"));
  const change = useCategoryChange();
  const [deleting, setDeleting] = useState<ServiceCategory | null>(null);
  const active = view === "active";
  // Archived rows: restore, and delete for good.
  const hasActions = active ? canManage : canManage || canDelete;

  if (categories.isPending) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border p-4" aria-busy>
        {Array.from({ length: 4 }, (_, row) => (
          <Skeleton key={row} className="h-8 w-full" />
        ))}
      </div>
    );
  }
  if (categories.isError) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Kategoriyalarni yuklab boʻlmadi</AlertTitle>
        <AlertDescription>{getCategoryError(categories.error)}</AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={() => categories.refetch()}>
            Qayta urinish
          </Button>
        </AlertAction>
      </Alert>
    );
  }
  const rows = categories.data;
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">{active ? <Tags /> : <Archive />}</EmptyMedia>
          <EmptyTitle>{active ? "Kategoriyalar yoʻq" : "Arxiv boʻsh"}</EmptyTitle>
          <EmptyDescription>
            {active
              ? "Xizmatlar guruhlari: masalan, Veb-saytlar, Botlar yoki Maxsus ishlab chiqish. Har bir xizmat bittasiga kiradi."
              : "Arxivlangan kategoriyalar shu yerda koʻrinadi."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const run = (next: CategoryChange, done: string, name: string) =>
    change.mutate(next, {
      onSuccess: () => toast.success(done, { description: name }),
      onError: (error) => toast.error(getCategoryError(error), { description: name }),
    });
  const busyId = change.isPending && change.variables && "id" in change.variables
    ? change.variables.id
    : null;
  const busy = (id: number, kind: CategoryChange["kind"]) =>
    busyId === id && change.variables?.kind === kind;

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Kategoriya</TableHead>
            {active ? <TableHead>Xizmatlar</TableHead> : null}
            {hasActions ? (
              <TableHead>
                <span className="sr-only">Amallar</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((category) => (
            <TableRow key={category.id}>
              <TableCell className="font-medium whitespace-normal">{category.name}</TableCell>
              {active ? (
                <TableCell className="tabular-nums">
                  {category.servicesCount > 0 ? (
                    <Link
                      href={servicesOf(category.id)}
                      className="underline decoration-border underline-offset-4 hover:decoration-current"
                    >
                      {category.servicesCount} ta
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
              ) : null}
              {hasActions ? (
                <TableCell className="w-0">
                  <div className="flex items-center justify-end gap-0.5">
                    {active ? (
                      <>
                        <ActionButton
                          label="Nomini oʻzgartirish"
                          tone="info"
                          disabled={change.isPending}
                          onClick={() => onRename(category)}
                        >
                          <PencilIcon />
                        </ActionButton>
                        <ActionButton
                          label="Arxivlash"
                          tone="warning"
                          disabled={change.isPending}
                          lockedReason={
                            category.servicesCount > 0
                              ? "avval xizmatlarni boshqa kategoriyaga oʻtkazing yoki arxivlang"
                              : null
                          }
                          onClick={() =>
                            run({ kind: "archive", id: category.id }, "Kategoriya arxivlandi", category.name)
                          }
                        >
                          {busy(category.id, "archive") ? <Spinner /> : <ArchiveIcon />}
                        </ActionButton>
                      </>
                    ) : (
                      <>
                        {canManage ? (
                          <ActionButton
                            label="Arxivdan tiklash"
                            tone="success"
                            disabled={change.isPending}
                            onClick={() =>
                              run({ kind: "restore", id: category.id }, "Kategoriya tiklandi", category.name)
                            }
                          >
                            {busy(category.id, "restore") ? <Spinner /> : <ArchiveRestoreIcon />}
                          </ActionButton>
                        ) : null}
                        {canDelete ? (
                          <ActionButton
                            label="Butunlay oʻchirish"
                            tone="destructive"
                            disabled={change.isPending}
                            onClick={() => setDeleting(category)}
                          >
                            {busy(category.id, "delete") ? <Spinner /> : <Trash2Icon />}
                          </ActionButton>
                        ) : null}
                      </>
                    )}
                  </div>
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="border-t px-4 py-3 text-sm text-muted-foreground">
        {active
          ? "Xizmatlari bor kategoriyani arxivlab boʻlmaydi: avval xizmatlarni boshqa kategoriyaga oʻtkazing yoki arxivlang."
          : "Butunlay faqat xato qoʻshilgan, hech bir xizmatda (arxivdagisida ham) ishlatilmagan kategoriya oʻchiriladi."}
      </p>
      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{deleting?.name} butunlay oʻchirilsinmi?</AlertDialogTitle>
            <AlertDialogDescription>
              Kategoriya roʻyxatdan oʻchiriladi. Buni ortga qaytarib boʻlmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                deleting &&
                run({ kind: "delete", id: deleting.id }, "Kategoriya butunlay oʻchirildi", deleting.name)
              }
            >
              Butunlay oʻchirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** "Yangi kategoriya" / rename. */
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
  const change = useCategoryChange();
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !change.isPending) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-sm">
        <NameForm
          key={formKey}
          target={target}
          change={change}
          onDone={() => onOpenChange(false)}
        />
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
  change: ReturnType<typeof useCategoryChange>;
  onDone: () => void;
}) {
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const initial = target.mode === "rename" ? target.category.name : "";
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim().replace(/\s+/g, " ");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmed) return setError("Nomini kiriting");
    if (target.mode === "rename" && trimmed === target.category.name) return onDone();
    setError(null);
    change.mutate(
      target.mode === "create"
        ? { kind: "create", name: trimmed }
        : { kind: "rename", id: target.category.id, name: trimmed },
      {
        onSuccess: () => {
          toast.success(
            target.mode === "create" ? "Kategoriya qoʻshildi" : "Kategoriya nomi oʻzgardi",
            { description: trimmed },
          );
          onDone();
        },
        onError: (failure) => setError(getCategoryError(failure)),
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{target.mode === "create" ? "Yangi kategoriya" : "Kategoriya nomi"}</DialogTitle>
        <DialogDescription>
          {target.mode === "create"
            ? "Xizmatlar guruhi: masalan, Veb-saytlar."
            : target.category.servicesCount > 0
              ? `Bu kategoriyadagi ${target.category.servicesCount} ta xizmatda ham yangi nom koʻrinadi.`
              : "Bu kategoriyada hali xizmat yoʻq."}
        </DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!error} data-disabled={change.isPending}>
            <FieldLabel htmlFor="category-name">Nomi</FieldLabel>
            <Input
              id="category-name"
              autoFocus
              autoComplete="off"
              maxLength={CATEGORY_NAME_MAX_LENGTH}
              placeholder="Masalan: Veb-saytlar"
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
            Bekor qilish
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={change.isPending}>
          {change.isPending ? <Spinner data-icon="inline-start" /> : null}
          {target.mode === "create" ? "Qoʻshish" : "Saqlash"}
        </Button>
      </DialogFooter>
    </>
  );
}
