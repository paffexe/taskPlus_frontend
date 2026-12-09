"use client";

import { useEffect, useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import type { RequestCard } from "@/entities/change-request";
import { EmployeePicker } from "@/entities/employee";
import { ManagerPicker } from "@/entities/manager";
import { ProjectPicker, type PickedProject } from "@/entities/project";
import { changeRequestRoute } from "@/shared/config";
import { todayDateOnly } from "@/shared/lib/format-date";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useCreateRequest, useUpdateRequest } from "../api/request-mutations";
import { DESCRIPTION_MAX_LENGTH, SHORT_TEXT_MAX_LENGTH, TITLE_MAX_LENGTH } from "../config/limits";
import { getRequestFormError } from "../model/request-error";
import {
  REQUEST_FORM_FIELDS,
  checkRequestDates,
  newRequestFormValues,
  requestFormSchema,
  toCreateRequestDto,
  toRequestFormValues,
  toUpdateRequestDto,
  type RequestFormValues,
} from "../model/request-form";
import { DateField } from "./DateField";

type RequestFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & (
  | {
      mode: "create";
      /** Start with this project picked (a project's "Yangi soʻrov"). */
      project: PickedProject | null;
      /** `change_requests.assign`: may pick who does it right away. */
      canAssign: boolean;
    }
  | { mode: "edit"; request: RequestCard }
);

/** "Yangi soʻrov" / "Soʻrovni tahrirlash". The form starts fresh each time it opens. */
export function RequestFormDialog(props: RequestFormDialogProps) {
  const { open, onOpenChange } = props;
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  const today = todayDateOnly();
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-xl">
        <RequestForm
          key={formKey}
          request={props.mode === "edit" ? props.request : null}
          initial={
            props.mode === "edit"
              ? toRequestFormValues(props.request)
              : newRequestFormValues(today, props.project)
          }
          today={today}
          canAssign={props.mode === "create" && props.canAssign}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function Optional() {
  return <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>;
}

function RequestForm({
  request,
  initial,
  today,
  canAssign,
  onBusyChange,
  onDone,
}: {
  request: RequestCard | null;
  initial: RequestFormValues;
  today: string;
  canAssign: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const router = useRouter();
  const createRequest = useCreateRequest();
  const updateRequest = useUpdateRequest(request?.id ?? 0);
  const isPending = createRequest.isPending || updateRequest.isPending;
  // For the manager placeholder: the picked project's manager.
  const [projectManager, setProjectManager] = useState<string | null>(null);
  const thisYear = Number(today.slice(0, 4));

  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<RequestFormValues>({
    resolver: joiResolver(requestFormSchema),
    defaultValues: initial,
  });

  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  // Fields are disabled while saving, so the one at fault gets focus once they are back.
  const failure = createRequest.error ?? updateRequest.error;
  useEffect(() => {
    const field = failure ? getRequestFormError(failure, REQUEST_FORM_FIELDS).field : undefined;
    if (field) setFocus(field);
  }, [failure, setFocus]);

  const onSubmit = handleSubmit((values) => {
    const dateProblem = checkRequestDates(values, today);
    if (dateProblem) {
      setError(dateProblem.field, { type: "rule", message: dateProblem.message });
      setFocus(dateProblem.field);
      return;
    }
    const onError = (error: unknown) => {
      const { field, message } = getRequestFormError(error, REQUEST_FORM_FIELDS);
      setError(field ?? "root", { type: "server", message });
    };
    if (request) {
      const dto = toUpdateRequestDto(values, request);
      if (Object.keys(dto).length === 0) return onDone();
      updateRequest.mutate(dto, {
        onSuccess: () => {
          toast.success("Oʻzgarishlar saqlandi");
          onDone();
        },
        onError,
      });
      return;
    }
    createRequest.mutate(toCreateRequestDto(values, today), {
      onSuccess: (card) => {
        toast.success("Soʻrov qoʻshildi");
        onDone();
        router.push(changeRequestRoute(card.id));
      },
      onError,
    });
  });

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{request ? "Soʻrovni tahrirlash" : "Yangi soʻrov"}</DialogTitle>
        <DialogDescription>
          {request
            ? `${request.project.name}, ${request.client.name}`
            : "Mijoz tayyor loyihada nimani tuzatish yoki qoʻshishni soʻradi?"}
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

          <Field data-invalid={!!errors.project} data-disabled={isPending}>
            <FieldLabel htmlFor={`${formId}-project`}>Loyiha</FieldLabel>
            <Controller
              control={control}
              name="project"
              render={({ field }) => (
                <ProjectPicker
                  id={`${formId}-project`}
                  ref={field.ref}
                  value={field.value}
                  // Later only another project of the same client.
                  clientId={request?.client.id}
                  onChange={(project, item) => {
                    field.onChange(project);
                    setProjectManager(item.manager.active ? item.manager.fullName : null);
                  }}
                  disabled={isPending}
                  invalid={!!errors.project}
                />
              )}
            />
            {errors.project ? (
              <FieldError errors={[errors.project]} />
            ) : request ? (
              <FieldDescription>Faqat shu mijozning boshqa loyihasiga oʻtkazish mumkin.</FieldDescription>
            ) : null}
          </Field>

          <Field data-invalid={!!errors.title} data-disabled={isPending}>
            <FieldLabel htmlFor={`${formId}-title`}>Mijoz nima soʻradi</FieldLabel>
            <Input
              id={`${formId}-title`}
              autoComplete="off"
              maxLength={TITLE_MAX_LENGTH}
              placeholder="Masalan: hisobotga filial ustunini qoʻshish"
              disabled={isPending}
              aria-invalid={!!errors.title}
              {...register("title")}
            />
            <FieldError errors={[errors.title]} />
          </Field>

          <Field data-invalid={!!errors.description} data-disabled={isPending}>
            <FieldLabel htmlFor={`${formId}-description`}>
              Batafsil <Optional />
            </FieldLabel>
            <Textarea
              id={`${formId}-description`}
              rows={4}
              maxLength={DESCRIPTION_MAX_LENGTH}
              placeholder="Qayerda, qanday ishlashi kerak, xato qachon chiqadi…"
              disabled={isPending}
              aria-invalid={!!errors.description}
              {...register("description")}
            />
            <FieldError errors={[errors.description]} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.moduleName} data-disabled={isPending}>
              <FieldLabel htmlFor={`${formId}-module`}>
                Modul <Optional />
              </FieldLabel>
              <Input
                id={`${formId}-module`}
                autoComplete="off"
                maxLength={SHORT_TEXT_MAX_LENGTH}
                placeholder="Masalan: Ombor"
                disabled={isPending}
                aria-invalid={!!errors.moduleName}
                {...register("moduleName")}
              />
              <FieldError errors={[errors.moduleName]} />
            </Field>
            <Field data-invalid={!!errors.requestedBy} data-disabled={isPending}>
              <FieldLabel htmlFor={`${formId}-requested-by`}>
                Kim soʻradi <Optional />
              </FieldLabel>
              <Input
                id={`${formId}-requested-by`}
                autoComplete="off"
                maxLength={SHORT_TEXT_MAX_LENGTH}
                placeholder="Mijoz tomonidagi odam"
                disabled={isPending}
                aria-invalid={!!errors.requestedBy}
                {...register("requestedBy")}
              />
              <FieldError errors={[errors.requestedBy]} />
            </Field>
            <DateField
              control={control}
              name="receivedOn"
              label="Kelgan sana"
              disabled={isPending}
              toYear={thisYear}
            />
            <DateField
              control={control}
              name="deadline"
              label="Muddat"
              optional
              disabled={isPending}
              toYear={thisYear + 5}
            />
            {/* Set by the status; corrected here only while the request is done. */}
            {request?.status === "DONE" ? (
              <DateField
                control={control}
                name="doneOn"
                label="Bajarilgan sana"
                disabled={isPending}
                toYear={thisYear}
              />
            ) : null}
          </div>

          {request ? null : (
            <div className="grid gap-4 sm:grid-cols-2">
              {canAssign ? (
                <Field data-invalid={!!errors.assignee} data-disabled={isPending}>
                  <FieldLabel htmlFor={`${formId}-assignee`}>
                    Ijrochi <Optional />
                  </FieldLabel>
                  <Controller
                    control={control}
                    name="assignee"
                    render={({ field }) => (
                      <EmployeePicker
                        id={`${formId}-assignee`}
                        ref={field.ref}
                        value={field.value}
                        onChange={field.onChange}
                        noneLabel="Keyin biriktiriladi"
                        disabled={isPending}
                        invalid={!!errors.assignee}
                      />
                    )}
                  />
                  {errors.assignee ? (
                    <FieldError errors={[errors.assignee]} />
                  ) : (
                    <FieldDescription>Ishni bajaradigan xodim.</FieldDescription>
                  )}
                </Field>
              ) : null}
              <Field data-invalid={!!errors.manager} data-disabled={isPending}>
                <FieldLabel htmlFor={`${formId}-manager`}>
                  Masʼul menejer <Optional />
                </FieldLabel>
                <Controller
                  control={control}
                  name="manager"
                  render={({ field }) => (
                    <ManagerPicker
                      id={`${formId}-manager`}
                      ref={field.ref}
                      value={field.value}
                      onChange={field.onChange}
                      noneLabel={
                        projectManager ? `Loyiha menejeri: ${projectManager}` : "Loyiha menejeri"
                      }
                      disabled={isPending}
                      invalid={!!errors.manager}
                    />
                  )}
                />
                {errors.manager ? (
                  <FieldError errors={[errors.manager]} />
                ) : (
                  <FieldDescription>Tanlanmasa, loyihaning menejeri boʻladi.</FieldDescription>
                )}
              </Field>
            </div>
          )}
        </FieldGroup>
      </form>

      <DialogFooter className="m-0 border-t p-4">
        <DialogClose asChild>
          <Button variant="outline" disabled={isPending}>
            Bekor qilish
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={isPending || (!!request && !isDirty)}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {request ? "Saqlash" : "Soʻrovni qoʻshish"}
        </Button>
      </DialogFooter>
    </>
  );
}
