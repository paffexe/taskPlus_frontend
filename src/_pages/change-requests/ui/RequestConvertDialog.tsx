"use client";

import { useEffect, useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckIcon, CircleAlert } from "lucide-react";
import { toast } from "sonner";
import type { RequestCard } from "@/entities/change-request";
import { EmployeePicker } from "@/entities/employee";
import { ManagerPicker } from "@/entities/manager";
import { orderQueries } from "@/entities/order";
import { ServicePicker } from "@/entities/service";
import { useSession } from "@/shared/api";
import { hasScopedPermission } from "@/shared/auth";
import { orderRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { todayDateOnly } from "@/shared/lib/format-date";
import { CURRENCIES } from "@/shared/lib/money";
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
  FieldLegend,
  FieldSet,
} from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { MoneyInput } from "@/shared/ui/money-input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useConvertRequest } from "../api/request-mutations";
import { MAX_PARTS, ORDER_NOTE_MAX_LENGTH, SHORT_TEXT_MAX_LENGTH } from "../config/limits";
import {
  CONVERT_FORM_FIELDS,
  checkConvertDates,
  convertFormSchema,
  convertFormValues,
  toConvertDto,
  type ConvertFormValues,
} from "../model/convert-form";
import { getRequestFormError } from "../model/request-error";
import { DateField } from "./DateField";
import { useTranslations } from "next-intl";

/** Turns a request the client pays for into an order (handoff §13). */
export function RequestConvertDialog({
  request,
  open,
  onOpenChange,
}: {
  request: RequestCard;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-xl">
        <ConvertForm
          key={formKey}
          request={request}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ConvertForm({
  request,
  onBusyChange,
  onDone,
}: {
  request: RequestCard;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const formId = useId();
  const router = useRouter();
  const { user } = useSession();
  const convert = useConvertRequest(request.id);
  const isPending = convert.isPending;
  const today = todayDateOnly();
  const thisYear = Number(today.slice(0, 4));
  // Whoever has the request starts the order's team, with the parts they do.
  const member = request.assignee?.active ? request.assignee : null;

  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm<ConvertFormValues>({
    resolver: joiResolver(convertFormSchema(t, !!member)),
    defaultValues: convertFormValues(request, today),
  });

  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  // Fields are disabled while saving, so the one at fault gets focus once they are back.
  const failure = convert.error;
  useEffect(() => {
    const field = failure ? getRequestFormError(t, failure, CONVERT_FORM_FIELDS).field : undefined;
    if (field && field !== "partIds") setFocus(field);
  }, [failure, setFocus, t]);

  const onSubmit = handleSubmit(async (values) => {
    const dateProblem = checkConvertDates(t, values, today);
    if (dateProblem) {
      setError(dateProblem.field, { type: "rule", message: dateProblem.message });
      setFocus(dateProblem.field);
      return;
    }
    try {
      // Awaited, not `mutate` callbacks: a converted request takes this dialog off the page.
      const card = await convert.mutateAsync(toConvertDto(values, today, !!member));
      toast.success(t("changeRequests.convertForm.buyurtmaYaratildi"));
      onDone();
      if (card.order && hasScopedPermission(user?.permissions ?? [], "orders.read")) {
        router.push(orderRoute(card.order.id));
      }
    } catch (error) {
      const { field, message } = getRequestFormError(t, error, CONVERT_FORM_FIELDS);
      setError(field ?? "root", { type: "server", message });
    }
  });

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{t("common.buyurtmagaAylantirish")}</DialogTitle>
        <DialogDescription>
          {t("changeRequests.convertForm.keyinSorovniOzgartiribBolmaydi", { title: request.title, name: request.project.name })}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.service} data-disabled={isPending}>
              <FieldLabel htmlFor={`${formId}-service`}>{t("common.xizmat")}</FieldLabel>
              <Controller
                control={control}
                name="service"
                render={({ field }) => (
                  <ServicePicker
                    id={`${formId}-service`}
                    ref={field.ref}
                    value={field.value}
                    onChange={(service, item) => {
                      field.onChange(service);
                      // The catalogue price, until the amount is typed by hand.
                      if (
                        item.defaultPrice &&
                        item.currency &&
                        !getFieldState("agreedAmount").isDirty
                      ) {
                        setValue("agreedAmount", item.defaultPrice, { shouldValidate: true });
                        setValue("currency", item.currency);
                      }
                    }}
                    disabled={isPending}
                    invalid={!!errors.service}
                  />
                )}
              />
              <FieldError errors={[errors.service]} />
            </Field>

            <Field data-invalid={!!errors.agreedAmount} data-disabled={isPending}>
              <FieldLabel htmlFor={`${formId}-amount`}>{t("common.kelishilganSumma")}</FieldLabel>
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="agreedAmount"
                  render={({ field }) => (
                    <MoneyInput
                      id={`${formId}-amount`}
                      ref={field.ref}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      placeholder={t("changeRequests.convertForm.amountExample")}
                      className="min-w-0 flex-1 tabular-nums"
                      disabled={isPending}
                      aria-invalid={!!errors.agreedAmount}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="currency"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange} disabled={isPending}>
                      <SelectTrigger className="w-24" aria-label={t("common.valyuta")}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {CURRENCIES.map((currency) => (
                            <SelectItem key={currency} value={currency}>
                              {currency}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <FieldError errors={[errors.agreedAmount]} />
            </Field>
          </div>

          <Field data-invalid={!!errors.moduleName} data-disabled={isPending}>
            <FieldLabel htmlFor={`${formId}-module`}>{t("changeRequests.convertForm.modulYokiIshNomi")}</FieldLabel>
            <Input
              id={`${formId}-module`}
              autoComplete="off"
              maxLength={SHORT_TEXT_MAX_LENGTH}
              disabled={isPending}
              aria-invalid={!!errors.moduleName}
              {...register("moduleName")}
            />
            <FieldError errors={[errors.moduleName]} />
          </Field>

          {member ? (
            <Controller
              control={control}
              name="partIds"
              render={({ field }) => (
                <PartsField
                  name={member.fullName}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.partIds?.message}
                  disabled={isPending}
                />
              )}
            />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.manager} data-disabled={isPending}>
              <FieldLabel htmlFor={`${formId}-manager`}>{t("common.masulMenejer")}</FieldLabel>
              <Controller
                control={control}
                name="manager"
                render={({ field }) => (
                  <ManagerPicker
                    id={`${formId}-manager`}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isPending}
                    invalid={!!errors.manager}
                  />
                )}
              />
              {errors.manager ? (
                <FieldError errors={[errors.manager]} />
              ) : request.manager.active ? null : (
                <FieldDescription>
                  {t("changeRequests.convertForm.endiMenejerEmasBoshqasini", { fullName: request.manager.fullName })}
                </FieldDescription>
              )}
            </Field>
            <Field data-invalid={!!errors.soldBy} data-disabled={isPending}>
              <FieldLabel htmlFor={`${formId}-sold-by`}>{t("common.sotganXodim")}</FieldLabel>
              <Controller
                control={control}
                name="soldBy"
                render={({ field }) => (
                  <EmployeePicker
                    id={`${formId}-sold-by`}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={t("common.masulMenejer")}
                    disabled={isPending}
                    invalid={!!errors.soldBy}
                  />
                )}
              />
              {errors.soldBy ? (
                <FieldError errors={[errors.soldBy]} />
              ) : (
                <FieldDescription>{t("changeRequests.convertForm.mijozBilanKelishganOdam")}</FieldDescription>
              )}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <DateField
              control={control}
              name="agreedAt"
              label={t("common.kelishilganSana")}
              disabled={isPending}
              toYear={thisYear}
            />
            <DateField
              control={control}
              name="startedAt"
              label={t("common.boshlanish")}
              optional
              disabled={isPending}
              toYear={thisYear + 5}
            />
            <DateField
              control={control}
              name="deadline"
              label={t("common.muddat")}
              optional
              disabled={isPending}
              toYear={thisYear + 5}
            />
          </div>

          <Field data-invalid={!!errors.note} data-disabled={isPending}>
            <FieldLabel htmlFor={`${formId}-note`}>
              {t("common.izoh")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id={`${formId}-note`}
              rows={2}
              maxLength={ORDER_NOTE_MAX_LENGTH}
              placeholder={t("changeRequests.convertForm.kelishuvShartlari")}
              disabled={isPending}
              aria-invalid={!!errors.note}
              {...register("note")}
            />
            <FieldError errors={[errors.note]} />
          </Field>
        </FieldGroup>
      </form>

      <DialogFooter className="m-0 border-t p-4">
        <DialogClose asChild>
          <Button variant="outline" disabled={isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={isPending}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {t("changeRequests.convertForm.buyurtmaYaratish")}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Which parts (Backend, Frontend…) the request's assignee does on the order. */
function PartsField({
  name,
  value,
  onChange,
  error,
  disabled,
}: {
  name: string;
  value: number[];
  onChange: (value: number[]) => void;
  error: string | undefined;
  disabled: boolean;
}) {
  const t = useTranslations();
  const parts = useQuery(orderQueries.parts("false"));
  const toggle = (id: number) => {
    if (value.includes(id)) onChange(value.filter((other) => other !== id));
    else if (value.length < MAX_PARTS) onChange([...value, id]);
  };
  return (
    <FieldSet data-invalid={!!error} data-disabled={disabled} className="gap-2">
      <FieldLegend variant="label" className="mb-2">
        {t("changeRequests.partsField.nimaIshQiladi", { name })}
      </FieldLegend>
      {parts.isPending ? (
        <Skeleton className="h-7 w-48" />
      ) : parts.isError ? (
        <FieldError>{t("changeRequests.partsField.qismlarRoyxatiniYuklabBolmadi")}</FieldError>
      ) : parts.data.length === 0 ? (
        <FieldError>
          {t("changeRequests.partsField.qismlarRoyxatiBoshAvval")}
        </FieldError>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {parts.data.map((part) => {
            const on = value.includes(part.id);
            return (
              <button
                key={part.id}
                type="button"
                aria-pressed={on}
                disabled={disabled}
                onClick={() => toggle(part.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50",
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:bg-muted",
                  error && !on && "border-destructive",
                )}
              >
                {on ? <CheckIcon className="size-3" /> : null}
                {part.name}
              </button>
            );
          })}
        </div>
      )}
      {error ? (
        <FieldError>{error}</FieldError>
      ) : (
        <FieldDescription>{t("changeRequests.partsField.ijrochiBuyurtmaJamoasigaQoshiladi")}</FieldDescription>
      )}
    </FieldSet>
  );
}
