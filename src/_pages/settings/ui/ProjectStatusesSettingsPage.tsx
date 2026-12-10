"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Archive,
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CircleAlert,
  PencilIcon,
  PlusIcon,
  ShieldX,
  StarIcon,
  Tags,
} from "lucide-react";
import { toast } from "sonner";
import { projectQueries, type ProjectStatus } from "@/entities/project";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { routes } from "@/shared/config";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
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
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/shared/ui/field";
import { IconActionButton as ActionButton } from "@/shared/ui/icon-action-button";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { useStatusChange, type StatusChange } from "../api/project-statuses";
import { STATUS_NAME_MAX_LENGTH, getStatusError } from "../model/status-error";
import { useTranslations } from "next-intl";

type View = "active" | "archived";

/** What the name dialog is for. */
type NameTarget = { mode: "create" } | { mode: "rename"; status: ProjectStatus };

/**
 * Settings → project statuses (handoff §8): the company's own list. One is the default (new
 * projects get it); the order here is the order everywhere.
 */
export function ProjectStatusesSettingsPage() {
  const t = useTranslations();
  const { user } = useSession();
  const [view, setView] = useState<View>("active");
  const [dialog, setDialog] = useState<NameTarget | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  if (!user) return null;

  const canRead = hasPermission(user.permissions, "projects.read");
  const canManage = hasPermission(user.permissions, "projects.manage_statuses");
  if (!canRead) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldX />
          </EmptyMedia>
          <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
          <EmptyDescription>{t("settings.projectStatusesSettingsPage.loyihaStatuslariniKorishUchun")}</EmptyDescription>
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
        {canManage ? (
          <Button onClick={() => openDialog({ mode: "create" })}>
            <PlusIcon data-icon="inline-start" />
            {t("settings.projectStatusesSettingsPage.yangiStatus")}
          </Button>
        ) : null}
      </div>
      <StatusesTable
        view={view}
        canManage={canManage}
        onRename={(status) => openDialog({ mode: "rename", status })}
      />
      {canManage && dialog ? (
        <NameDialog target={dialog} open={dialogOpen} onOpenChange={setDialogOpen} />
      ) : null}
    </div>
  );
}

function StatusesTable({
  view,
  canManage,
  onRename,
}: {
  view: View;
  canManage: boolean;
  onRename: (status: ProjectStatus) => void;
}) {
  const t = useTranslations();
  const statuses = useQuery(projectQueries.statuses(view === "active" ? "false" : "true"));
  const change = useStatusChange();
  const active = view === "active";

  if (statuses.isPending) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border p-4" aria-busy>
        {Array.from({ length: 4 }, (_, row) => (
          <Skeleton key={row} className="h-8 w-full" />
        ))}
      </div>
    );
  }
  if (statuses.isError) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>{t("settings.statusesTable.statuslarniYuklabBolmadi")}</AlertTitle>
        <AlertDescription>{getStatusError(t, statuses.error)}</AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" onClick={() => statuses.refetch()}>
            {t("common.qaytaUrinish")}
          </Button>
        </AlertAction>
      </Alert>
    );
  }
  // In the list order the server keeps.
  const rows = statuses.data;
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">{active ? <Tags /> : <Archive />}</EmptyMedia>
          <EmptyTitle>{active ? t("settings.statusesTable.statuslarYoq") : t("common.arxivBosh")}</EmptyTitle>
          <EmptyDescription>
            {active
              ? t("settings.statusesTable.loyihaningHolatiniKorsatadiganNomlar")
              : t("settings.statusesTable.arxivlanganStatuslarShuYerda")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const run = (next: StatusChange, done: string) =>
    change.mutate(next, {
      onSuccess: () => toast.success(done),
      onError: (error) => toast.error(getStatusError(t, error)),
    });
  const move = (index: number, by: -1 | 1) => {
    const ids = rows.map((status) => status.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    change.mutate(
      { kind: "order", ids },
      { onError: (error) => toast.error(getStatusError(t, error)) },
    );
  };
  const busyId =
    change.isPending && change.variables && "id" in change.variables ? change.variables.id : null;

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            {active && canManage ? (
              <TableHead className="w-0">
                <span className="sr-only">{t("settings.statusesTable.tartib")}</span>
              </TableHead>
            ) : null}
            <TableHead>{t("common.status")}</TableHead>
            <TableHead>{t("common.loyihalar")}</TableHead>
            {canManage ? (
              <TableHead>
                <span className="sr-only">{t("common.amallar")}</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((status, index) => (
            <TableRow key={status.id}>
              {active && canManage ? (
                <TableCell className="w-0">
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("settings.statusesTable.yuqoriga", { name: status.name })}
                      disabled={index === 0 || change.isPending}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUpIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("settings.statusesTable.pastga", { name: status.name })}
                      disabled={index === rows.length - 1 || change.isPending}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDownIcon />
                    </Button>
                  </div>
                </TableCell>
              ) : null}
              <TableCell>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{status.name}</span>
                  {status.isDefault ? (
                    <Badge variant="secondary">
                      <StarIcon data-icon="inline-start" />
                      {t("settings.statusesTable.standart")}
                    </Badge>
                  ) : null}
                </div>
              </TableCell>
              <TableCell className="tabular-nums">
                {status.projectsCount > 0 ? (
                  <Link
                    href={`${routes.projects}?${new URLSearchParams({ status: String(status.id) })}`}
                    className="underline decoration-border underline-offset-4 hover:decoration-current"
                  >
                    {t("settings.statusesTable.ta", { projectsCount: status.projectsCount })}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              {canManage ? (
                <TableCell className="w-0">
                  <div className="flex items-center justify-end gap-0.5">
                    {active ? (
                      <>
                        <ActionButton
                          label={t("common.nominiOzgartirish")}
                          tone="info"
                          disabled={change.isPending}
                          onClick={() => onRename(status)}
                        >
                          <PencilIcon />
                        </ActionButton>
                        {status.isDefault ? null : (
                          <ActionButton
                            label={t("settings.statusesTable.standartQilish")}
                            tone="info"
                            disabled={change.isPending}
                            onClick={() =>
                              run({ kind: "default", id: status.id }, t("settings.statusesTable.standartStatusOzgardi"))
                            }
                          >
                            {busyId === status.id && change.variables?.kind === "default" ? (
                              <Spinner />
                            ) : (
                              <StarIcon />
                            )}
                          </ActionButton>
                        )}
                        <ActionButton
                          label={t("common.arxivlash")}
                          tone="warning"
                          disabled={change.isPending}
                          lockedReason={
                            status.isDefault
                              ? t("settings.statusesTable.avvalBoshqasiniStandartQiling")
                              : status.projectsCount > 0
                                ? t("settings.statusesTable.avvalLoyihalarniBoshqaStatusga")
                                : null
                          }
                          onClick={() =>
                            run({ kind: "archive", id: status.id }, t("settings.statusesTable.statusArxivlandi"))
                          }
                        >
                          {busyId === status.id && change.variables?.kind === "archive" ? (
                            <Spinner />
                          ) : (
                            <ArchiveIcon />
                          )}
                        </ActionButton>
                      </>
                    ) : (
                      <ActionButton
                        label={t("common.arxivdanTiklash")}
                        tone="success"
                        disabled={change.isPending}
                        onClick={() =>
                          run({ kind: "restore", id: status.id }, t("settings.statusesTable.statusTiklandi"))
                        }
                      >
                        {busyId === status.id ? <Spinner /> : <ArchiveRestoreIcon />}
                      </ActionButton>
                    )}
                  </div>
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {active ? (
        <p className="border-t px-4 py-3 text-sm text-muted-foreground">
          {t("settings.statusesTable.yangiLoyihagaStandartStatus")}
        </p>
      ) : null}
    </div>
  );
}

/** "Yangi status" / rename: a name, and for a new one whether it becomes the default. */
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
  const change = useStatusChange();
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
  change: ReturnType<typeof useStatusChange>;
  onDone: () => void;
}) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const initial = target.mode === "rename" ? target.status.name : "";
  const [name, setName] = useState(initial);
  const [isDefault, setIsDefault] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim().replace(/\s+/g, " ");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmed) return setError(t("common.nominiKiriting"));
    if (target.mode === "rename" && trimmed === target.status.name) return onDone();
    setError(null);
    change.mutate(
      target.mode === "create"
        ? { kind: "create", name: trimmed, isDefault }
        : { kind: "rename", id: target.status.id, name: trimmed },
      {
        onSuccess: () => {
          toast.success(target.mode === "create" ? t("settings.nameForm.statusQoshildi") : t("settings.nameForm.statusNomiOzgardi"));
          onDone();
        },
        onError: (failure) => setError(getStatusError(t, failure)),
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{target.mode === "create" ? t("settings.nameForm.yangiStatus") : t("settings.nameForm.statusNomi")}</DialogTitle>
        <DialogDescription>
          {target.mode === "create"
            ? t("settings.nameForm.royxatOxirigaQoshiladi")
            : t("settings.nameForm.buStatusdagiTaLoyihada", { projectsCount: target.status.projectsCount })}
        </DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!error} data-disabled={change.isPending}>
            <FieldLabel htmlFor="status-name">{t("common.nomi")}</FieldLabel>
            <Input
              id="status-name"
              autoFocus
              autoComplete="off"
              maxLength={STATUS_NAME_MAX_LENGTH}
              placeholder={t("settings.nameForm.masalanQollabQuvvatlashda")}
              disabled={change.isPending}
              aria-invalid={!!error}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {error ? <FieldError>{error}</FieldError> : null}
          </Field>
          {target.mode === "create" ? (
            <FieldLabel htmlFor="status-default">
              <Field orientation="horizontal" data-disabled={change.isPending}>
                <Checkbox
                  id="status-default"
                  checked={isDefault}
                  onCheckedChange={(value) => setIsDefault(value === true)}
                  disabled={change.isPending}
                />
                <FieldContent>
                  <FieldTitle>{t("settings.nameForm.standartStatus")}</FieldTitle>
                  <FieldDescription>{t("settings.nameForm.yangiLoyihalargaShuStatus")}</FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
          ) : null}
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
