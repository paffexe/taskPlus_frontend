"use client";

import { useEffect, useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { CompanyPicker, type ClientRef } from "@/entities/client";
import { ManagerPicker, type PickedManager } from "@/entities/manager";
import type { ProjectCard } from "@/entities/project";
import { projectRoute } from "@/shared/config";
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useCreateProject, useUpdateProject } from "../api/project-mutations";
import { getProjectFormError } from "../model/project-error";
import {
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  newProjectFormValues,
  projectFormSchema,
  toCreateProjectDto,
  toProjectFormValues,
  toUpdateProjectDto,
  type ProjectFormValues,
} from "../model/project-form";
import { StatusSelect, useDefaultStatusId } from "./StatusSelect";

type ProjectFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & (
  | {
      mode: "create";
      /** Start with this client picked (a client card's "Loyiha qoʻshish"). */
      client?: (ClientRef & { manager?: PickedManager | null }) | null;
    }
  | { mode: "edit"; project: ProjectCard }
);

/** "Yangi loyiha" / "Loyihani tahrirlash". The form starts fresh each time it opens. */
export function ProjectFormDialog(props: ProjectFormDialogProps) {
  const { open, onOpenChange } = props;
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-lg">
        <ProjectForm
          key={formKey}
          project={props.mode === "edit" ? props.project : null}
          initial={
            props.mode === "edit"
              ? toProjectFormValues(props.project)
              : newProjectFormValues(props.client ?? null)
          }
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ProjectForm({
  project,
  initial,
  onBusyChange,
  onDone,
}: {
  project: ProjectCard | null;
  initial: ProjectFormValues;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const router = useRouter();
  const creating = !project;
  const createProject = useCreateProject();
  const updateProject = useUpdateProject(project?.id ?? 0);
  const isPending = createProject.isPending || updateProject.isPending;
  const defaultStatusId = useDefaultStatusId();

  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    getValues,
    getFieldState,
    formState: { errors, isDirty },
  } = useForm<ProjectFormValues>({
    resolver: joiResolver(projectFormSchema(creating)),
    defaultValues: initial,
  });

  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  // A new project gets the default status once the list loads.
  useEffect(() => {
    if (creating && defaultStatusId && getValues("statusId") === null) {
      setValue("statusId", defaultStatusId);
    }
  }, [creating, defaultStatusId, getValues, setValue]);

  const failure = createProject.error ?? updateProject.error;
  useEffect(() => {
    const field = failure ? getProjectFormError(failure).field : undefined;
    if (field && field !== "statusId") setFocus(field);
  }, [failure, setFocus]);

  const onSubmit = handleSubmit((values) => {
    const onError = (error: unknown) => {
      const { field, message } = getProjectFormError(error);
      setError(field ?? "root", { type: "server", message });
    };
    if (project) {
      const dto = toUpdateProjectDto(values, project);
      if (Object.keys(dto).length === 0) return onDone();
      updateProject.mutate(dto, {
        onSuccess: (card) => {
          toast.success("Oʻzgarishlar saqlandi", { description: card.name });
          onDone();
        },
        onError,
      });
      return;
    }
    createProject.mutate(toCreateProjectDto(values), {
      onSuccess: (card) => {
        toast.success("Loyiha qoʻshildi", { description: `${card.name}, ${card.client.name}` });
        onDone();
        router.push(projectRoute(card.id));
      },
      onError,
    });
  });

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{project ? "Loyihani tahrirlash" : "Yangi loyiha"}</DialogTitle>
        <DialogDescription>
          {project
            ? `${project.name}, ${project.client.name}`
            : "Mijozning dasturi yoki tizimi: masalan, CRM yoki HR."}
        </DialogDescription>
      </DialogHeader>

      <form id={formId} onSubmit={onSubmit} noValidate className="overflow-y-auto p-4">
        <FieldGroup>
          {errors.root?.message ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          ) : null}

          {creating ? (
            <Field data-invalid={!!errors.client} data-disabled={isPending}>
              <FieldLabel htmlFor="project-client">Mijoz</FieldLabel>
              <Controller
                control={control}
                name="client"
                render={({ field }) => (
                  <CompanyPicker
                    id="project-client"
                    ref={field.ref}
                    level="all"
                    value={field.value}
                    onChange={(client, item) => {
                      field.onChange(client);
                      // The client's manager until another one is picked.
                      if (!getFieldState("manager").isDirty) {
                        setValue(
                          "manager",
                          item.manager && item.manager.active ? item.manager : null,
                        );
                      }
                    }}
                    disabled={isPending}
                    invalid={!!errors.client}
                  />
                )}
              />
              {errors.client ? (
                <FieldError errors={[errors.client]} />
              ) : (
                <FieldDescription>
                  Loyiha keyin boshqa mijozga koʻchirilmaydi.
                </FieldDescription>
              )}
            </Field>
          ) : null}

          <Field data-invalid={!!errors.name} data-disabled={isPending}>
            <FieldLabel htmlFor="project-name">Nomi</FieldLabel>
            <Input
              id="project-name"
              autoComplete="off"
              autoFocus={!creating || !!initial.client}
              maxLength={PROJECT_NAME_MAX_LENGTH}
              disabled={isPending}
              aria-invalid={!!errors.name}
              {...register("name")}
            />
            {errors.name ? (
              <FieldError errors={[errors.name]} />
            ) : (
              <FieldDescription>Bir mijozda bir xil nomli ikkita loyiha boʻlmaydi.</FieldDescription>
            )}
          </Field>

          {creating ? (
            <Field data-invalid={!!errors.manager} data-disabled={isPending}>
              <FieldLabel htmlFor="project-manager">Masʼul menejer</FieldLabel>
              <Controller
                control={control}
                name="manager"
                render={({ field }) => (
                  <ManagerPicker
                    id="project-manager"
                    ref={field.ref}
                    value={field.value}
                    onChange={(manager) => field.onChange(manager)}
                    placeholder="Mijozning menejeri"
                    disabled={isPending}
                    invalid={!!errors.manager}
                  />
                )}
              />
              {errors.manager ? (
                <FieldError errors={[errors.manager]} />
              ) : (
                <FieldDescription>
                  Tanlanmasa, mijozning menejeri boʻladi. Keyin loyiha kartasidan almashtirish
                  mumkin.
                </FieldDescription>
              )}
            </Field>
          ) : null}

          <Field data-invalid={!!errors.statusId} data-disabled={isPending}>
            <FieldLabel htmlFor="project-status">Status</FieldLabel>
            <Controller
              control={control}
              name="statusId"
              render={({ field }) => (
                <StatusSelect
                  id="project-status"
                  value={field.value}
                  onChange={field.onChange}
                  current={project?.status}
                  disabled={isPending}
                  invalid={!!errors.statusId}
                />
              )}
            />
            <FieldError errors={[errors.statusId]} />
          </Field>

          <Field data-invalid={!!errors.description} data-disabled={isPending}>
            <FieldLabel htmlFor="project-description">
              Tavsif <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
            </FieldLabel>
            <Textarea
              id="project-description"
              rows={4}
              maxLength={PROJECT_DESCRIPTION_MAX_LENGTH}
              placeholder="Nima qiladi, kim foydalanadi, qayerda ishlaydi…"
              disabled={isPending}
              aria-invalid={!!errors.description}
              {...register("description")}
            />
            <FieldError errors={[errors.description]} />
          </Field>
        </FieldGroup>
      </form>

      <DialogFooter className="m-0 border-t p-4">
        <DialogClose asChild>
          <Button variant="outline" disabled={isPending}>
            Bekor qilish
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={isPending || (!creating && !isDirty)}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {creating ? "Loyihani qoʻshish" : "Saqlash"}
        </Button>
      </DialogFooter>
    </>
  );
}
