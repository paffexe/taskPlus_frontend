"use client";

import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { OPEN_REQUEST_STATUSES, requestQueries } from "@/entities/change-request";
import { MANAGER_REASON_MAX_LENGTH, ManagerPicker, type PickedManager } from "@/entities/manager";
import { OPEN_ORDER_STATUSES, orderQueries } from "@/entities/order";
import type { ProjectCard } from "@/entities/project";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertDescription } from "@/shared/ui/alert";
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
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import {
  useReassignProjectOrders,
  useReassignProjectRequests,
  useReassignProjects,
  useSetProjectManager,
} from "../api/project-mutations";
import { getProjectActionError } from "../model/project-error";
import { useLocale, useTranslations } from "next-intl";

type Target =
  /** One project: PUT /projects/:id/manager. */
  | { kind: "project"; project: ProjectCard }
  /**
   * Every active project of one manager (e.g. someone who is leaving):
   * POST /projects/reassign-manager without `clientId`.
   */
  | {
      kind: "all";
      from: PickedManager;
      count: number;
      /** After the move: e.g. show the new manager's projects. */
      onMoved?: (to: PickedManager) => void;
    };

type ProjectManagerDialogProps = Target & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Changes a project's manager, or moves all of one manager's projects to another. */
export function ProjectManagerDialog(props: ProjectManagerDialogProps) {
  const { open, onOpenChange } = props;
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <ManagerForm
          key={formKey}
          target={props.kind === "project" ? { kind: "project", project: props.project } : { kind: "all", from: props.from, count: props.count, onMoved: props.onMoved }}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ManagerForm({
  target,
  onBusyChange,
  onDone,
}: {
  target: Target;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const project = target.kind === "project" ? target.project : null;
  const from = target.kind === "project" ? target.project.manager : target.from;
  const setManager = useSetProjectManager(project?.id ?? 0);
  const reassign = useReassignProjects();
  const [manager, setManagerValue] = useState<PickedManager | null>(project ? from : null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const openOrders = useMovableOrders(project, from.id);
  const openRequests = useMovableRequests(project, from.id);
  const reassignOrders = useReassignProjectOrders();
  const reassignRequests = useReassignProjectRequests();
  const [moveOrders, setMoveOrders] = useState(true);
  const [moveRequests, setMoveRequests] = useState(true);
  const pending =
    setManager.isPending ||
    reassign.isPending ||
    reassignOrders.isPending ||
    reassignRequests.isPending;
  const changed = !!manager && manager.id !== from.id;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!manager || !changed) return;
    setError(null);
    onBusyChange(true);
    const why = reason.trim() || undefined;
    const onError = (failure: unknown) => {
      onBusyChange(false);
      setError(getProjectActionError(t, failure));
    };
    if (project) {
      setManager.mutate(
        { managerId: manager.id, reason: why },
        {
          onSuccess: async (card) => {
            const dto = {
              fromManagerId: from.id,
              toManagerId: manager.id,
              projectId: card.id,
              ...(why ? { reason: why } : {}),
            };
            // The manager is saved either way; what was ticked follows in requests of its own.
            const [orders, requests] = await Promise.allSettled([
              openOrders > 0 && moveOrders ? reassignOrders.mutateAsync(dto) : null,
              openRequests > 0 && moveRequests ? reassignRequests.mutateAsync(dto) : null,
            ]);
            const left = [
              orders.status === "rejected" ? t("projects.managerForm.buyurtmalar") : null,
              requests.status === "rejected" ? t("projects.managerForm.sorovlar") : null,
            ].filter(Boolean);
            if (left.length === 0) toast.success(t("common.menejerAlmashtirildi"));
            else {
              const items = new Intl.ListFormat(locale, { type: "conjunction" }).format(left as string[]);
              toast.warning(t("projects.managerForm.partlyMoved", { items }));
            }
            onBusyChange(false);
            onDone();
          },
          onError,
        },
      );
      return;
    }
    reassign.mutate(
      { fromManagerId: from.id, toManagerId: manager.id, ...(why ? { reason: why } : {}) },
      {
        onSuccess: ({ moved }) => {
          onBusyChange(false);
          toast.success(t("common.projectsMoved", { moved }));
          onDone();
          if (target.kind === "all") target.onMoved?.(manager);
        },
        onError,
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{project ? t("common.menejerniAlmashtirish") : t("projects.managerForm.loyihalarniBoshqaMenejergaOtkazish")}</DialogTitle>
        <DialogDescription>
          {project
            ? `${project.name}, ${project.client.name}`
            : t("projects.managerForm.ningBarchaFaolLoyihalari", { fullName: from.fullName, value: target.kind === "all" ? target.count : 0 })}
        </DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          {error ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <Field data-disabled={pending}>
            <FieldLabel htmlFor="project-manager-pick">
              {project ? t("common.masulMenejer") : t("common.yangiMenejer")}
            </FieldLabel>
            <ManagerPicker
              id="project-manager-pick"
              value={manager}
              onChange={setManagerValue}
              excludeId={project ? undefined : from.id}
              disabled={pending}
            />
            {project ? (
              <FieldDescription>
                {t("common.currentPerson", { fullName: from.fullName })}{from.active ? "" : ` ${t("common.leftCompanySuffix")}`}
              </FieldDescription>
            ) : null}
          </Field>
          <Field data-disabled={pending}>
            <FieldLabel htmlFor="project-manager-reason">
              {t("common.sabab")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id="project-manager-reason"
              rows={2}
              maxLength={MANAGER_REASON_MAX_LENGTH}
              placeholder={project ? t("common.masalanMijozIltimosiBilan") : t("common.masalanIshdanKetdi")}
              disabled={pending}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <FieldDescription>
              {project ? t("common.menejerTarixidaSaqlanadi") : t("projects.managerForm.harBirLoyihaningTarixida")}
            </FieldDescription>
          </Field>
          {openOrders > 0 ? (
            <AlsoMove
              id={`${formId}-orders`}
              title={t("projects.managerForm.loyihaningOchiqBuyurtmalariniHam")}
              description={t("projects.managerForm.openOrdersNote", { fullName: from.fullName, openOrders })}
              checked={moveOrders}
              onChange={setMoveOrders}
              disabled={pending}
            />
          ) : null}
          {openRequests > 0 ? (
            <AlsoMove
              id={`${formId}-requests`}
              title={t("projects.managerForm.loyihaningOchiqSorovlariniHam")}
              description={t("projects.managerForm.openRequestsNote", { fullName: from.fullName, openRequests })}
              checked={moveRequests}
              onChange={setMoveRequests}
              disabled={pending}
            />
          ) : null}
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={pending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={pending || !changed}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {project ? t("common.saqlash") : t("common.otkazish")}
        </Button>
      </DialogFooter>
    </>
  );
}

/** A checkbox: take the manager's open work in this project along. */
function AlsoMove({
  id,
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
}) {
  return (
    <FieldLabel htmlFor={id}>
      <Field orientation="horizontal" data-disabled={disabled}>
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(value) => onChange(value === true)}
          disabled={disabled}
        />
        <FieldContent>
          <FieldTitle>{title}</FieldTitle>
          <FieldDescription>{description}</FieldDescription>
        </FieldContent>
      </Field>
    </FieldLabel>
  );
}

/**
 * How many open orders of this project the old manager runs: the checkbox shows when there
 * are some and the user may move them (`orders.update`). 0 for the "all projects" form.
 */
function useMovableOrders(project: ProjectCard | null, managerId: number): number {
  const { user } = useSession();
  const canMove = !!project && hasPermission(user?.permissions ?? [], "orders.update");
  const orders = useQuery({
    ...orderQueries.list({
      projectId: project?.id ?? 0,
      managerId,
      statuses: OPEN_ORDER_STATUSES,
      archived: "false",
      sort: "id",
      order: "asc",
      page: 1,
      pageSize: 1,
    }),
    enabled: canMove,
  });
  return canMove ? (orders.data?.total ?? 0) : 0;
}

/** The same for the project's open change requests (`change_requests.update`). */
function useMovableRequests(project: ProjectCard | null, managerId: number): number {
  const { user } = useSession();
  const canMove = !!project && hasPermission(user?.permissions ?? [], "change_requests.update");
  const requests = useQuery({
    ...requestQueries.list({
      projectId: project?.id ?? 0,
      managerId,
      statuses: OPEN_REQUEST_STATUSES,
      archived: "false",
      sort: "id",
      order: "asc",
      page: 1,
      pageSize: 1,
    }),
    enabled: canMove,
  });
  return canMove ? (requests.data?.total ?? 0) : 0;
}
