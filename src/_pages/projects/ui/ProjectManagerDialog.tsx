"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { MANAGER_REASON_MAX_LENGTH, ManagerPicker, type PickedManager } from "@/entities/manager";
import type { ProjectCard } from "@/entities/project";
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
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useReassignProjects, useSetProjectManager } from "../api/project-mutations";
import { getProjectActionError } from "../model/project-error";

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
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const project = target.kind === "project" ? target.project : null;
  const from = target.kind === "project" ? target.project.manager : target.from;
  const setManager = useSetProjectManager(project?.id ?? 0);
  const reassign = useReassignProjects();
  const [manager, setManagerValue] = useState<PickedManager | null>(project ? from : null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = setManager.isPending || reassign.isPending;
  const changed = !!manager && manager.id !== from.id;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!manager || !changed) return;
    setError(null);
    onBusyChange(true);
    const why = reason.trim() || undefined;
    const onError = (failure: unknown) => {
      onBusyChange(false);
      setError(getProjectActionError(failure));
    };
    if (project) {
      setManager.mutate(
        { managerId: manager.id, reason: why },
        {
          onSuccess: (card) => {
            onBusyChange(false);
            toast.success("Menejer almashtirildi", { description: card.name });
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
          toast.success(`${moved} ta loyiha oʻtkazildi`, {
            description: `${from.fullName} → ${manager.fullName}`,
          });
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
        <DialogTitle>{project ? "Menejerni almashtirish" : "Loyihalarni boshqa menejerga oʻtkazish"}</DialogTitle>
        <DialogDescription>
          {project
            ? `${project.name}, ${project.client.name}`
            : `${from.fullName}ning barcha faol loyihalari (${target.kind === "all" ? target.count : 0} ta) yangi menejerga oʻtadi. Arxivdagi loyihalar oʻzgarmaydi.`}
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
              {project ? "Masʼul menejer" : "Yangi menejer"}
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
                Hozir: {from.fullName}
                {from.active ? "" : " (ishdan ketgan)"}
              </FieldDescription>
            ) : null}
          </Field>
          <Field data-disabled={pending}>
            <FieldLabel htmlFor="project-manager-reason">
              Sabab <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
            </FieldLabel>
            <Textarea
              id="project-manager-reason"
              rows={2}
              maxLength={MANAGER_REASON_MAX_LENGTH}
              placeholder={project ? "Masalan: mijoz iltimosi bilan" : "Masalan: ishdan ketdi"}
              disabled={pending}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <FieldDescription>
              {project ? "Menejer tarixida saqlanadi." : "Har bir loyihaning tarixida saqlanadi."}
            </FieldDescription>
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={pending}>
            Bekor qilish
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={pending || !changed}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {project ? "Saqlash" : "Oʻtkazish"}
        </Button>
      </DialogFooter>
    </>
  );
}
