"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useRouter } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { EmployeePicker } from "@/entities/employee";
import { ManagerPicker } from "@/entities/manager";
import {
  WORK_TYPES,
  isOrderLocked,
  workTypeHints,
  workTypeLabels,
  type OrderCard,
  type WorkType,
} from "@/entities/order";
import { ProjectPicker, type PickedProject } from "@/entities/project";
import { ServicePicker } from "@/entities/service";
import { orderRoute } from "@/shared/config";
import { todayDateOnly } from "@/shared/lib/format-date";
import { CURRENCIES, type Currency } from "@/shared/lib/money";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { cn } from "@/shared/lib/cn";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { DatePicker } from "@/shared/ui/date-picker";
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
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useCreateOrder, useUpdateOrder } from "../api/order-mutations";
import { getOrderFormError } from "../model/order-error";
import {
  MODULE_NAME_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  checkOrderDates,
  newOrderFormValues,
  orderFormSchema,
  toCreateOrderDto,
  toOrderFormValues,
  toUpdateOrderDto,
  type OrderFormValues,
} from "../model/order-form";
import { useTranslations } from "next-intl";

type OrderFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `orders.read_amounts`: the amount is shown, and asked for. */
  canReadAmounts: boolean;
} & (
  | {
      mode: "create";
      /** Start with this project picked (a project's "Yangi buyurtma"). */
      project?: PickedProject | null;
    }
  | { mode: "edit"; order: OrderCard }
);

/** "Yangi buyurtma" / "Buyurtmani tahrirlash". The form starts fresh each time it opens. */
export function OrderFormDialog(props: OrderFormDialogProps) {
  const { open, onOpenChange, canReadAmounts } = props;
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  const today = todayDateOnly();
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-2xl">
        <OrderForm
          key={formKey}
          order={props.mode === "edit" ? props.order : null}
          initial={
            props.mode === "edit"
              ? toOrderFormValues(props.order)
              : newOrderFormValues(today, props.project ?? null)
          }
          today={today}
          canReadAmounts={canReadAmounts}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function OrderForm({
  order,
  initial,
  today,
  canReadAmounts,
  onBusyChange,
  onDone,
}: {
  order: OrderCard | null;
  initial: OrderFormValues;
  today: string;
  canReadAmounts: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const router = useRouter();
  const creating = !order;
  // Work hasn't started: the start date is a plan.
  const startPlanned = !order || order.status === "NEW";
  const createOrder = useCreateOrder();
  const updateOrder = useUpdateOrder(order?.id ?? 0);
  const isPending = createOrder.isPending || updateOrder.isPending;
  // The manager's name for the placeholder: the picked project's manager.
  const [projectManager, setProjectManager] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    setValue,
    getFieldState,
    formState: { errors, isDirty },
  } = useForm<OrderFormValues>({
    resolver: joiResolver(orderFormSchema(t, canReadAmounts)),
    defaultValues: initial,
  });

  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  const failure = createOrder.error ?? updateOrder.error;
  useEffect(() => {
    const field = failure ? getOrderFormError(t, failure).field : undefined;
    if (field) setFocus(field);
  }, [failure, setFocus, t]);

  const [startedAt, deliveredAt, acceptedAt] = useWatch({
    control,
    name: ["startedAt", "deliveredAt", "acceptedAt"],
  });

  const onSubmit = handleSubmit((values) => {
    const dateProblem = checkOrderDates(t, values, today, startPlanned);
    if (dateProblem) {
      setError(dateProblem.field, { type: "rule", message: dateProblem.message });
      setFocus(dateProblem.field);
      return;
    }
    const onError = (error: unknown) => {
      const { field, message } = getOrderFormError(t, error);
      setError(field ?? "root", { type: "server", message });
    };
    if (order) {
      const dto = toUpdateOrderDto(values, order, canReadAmounts);
      if (Object.keys(dto).length === 0) return onDone();
      updateOrder.mutate(dto, {
        onSuccess: () => {
          toast.success(t("common.ozgarishlarSaqlandi"));
          onDone();
        },
        onError,
      });
      return;
    }
    createOrder.mutate(toCreateOrderDto(values, today), {
      onSuccess: (card) => {
        toast.success(t("orders.orderForm.buyurtmaQoshildi"));
        onDone();
        router.push(orderRoute(card.id));
      },
      onError,
    });
  });

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{order ? t("orders.orderForm.buyurtmaniTahrirlash") : t("common.yangiBuyurtma")}</DialogTitle>
        <DialogDescription>
          {order
            ? `${order.moduleName}, ${order.project.name}`
            : t("orders.orderForm.mijozLoyihadanOlinadiBuyurtma")}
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
            <Field data-invalid={!!errors.project} data-disabled={isPending}>
              <FieldLabel htmlFor="order-project">{t("common.loyiha")}</FieldLabel>
              <Controller
                control={control}
                name="project"
                render={({ field }) => (
                  <ProjectPicker
                    id="order-project"
                    ref={field.ref}
                    value={field.value}
                    // Later only another project of the same client.
                    clientId={order?.client.id}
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
              ) : (
                <FieldDescription>
                  {creating
                    ? t("orders.orderForm.mijozLoyihadanOlinadi")
                    : t("orders.orderForm.faqatShuMijozningBoshqa")}
                </FieldDescription>
              )}
            </Field>

            <Field data-invalid={!!errors.service} data-disabled={isPending}>
              <FieldLabel htmlFor="order-service">{t("common.xizmat")}</FieldLabel>
              <Controller
                control={control}
                name="service"
                render={({ field }) => (
                  <ServicePicker
                    id="order-service"
                    ref={field.ref}
                    value={field.value}
                    onChange={(service, item) => {
                      field.onChange(service);
                      // The catalogue price, until the amount is typed by hand.
                      if (
                        canReadAmounts &&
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
              {errors.service ? (
                <FieldError errors={[errors.service]} />
              ) : canReadAmounts && creating ? (
                <FieldDescription>{t("orders.orderForm.summaXizmatNarxidanToldiriladi")}</FieldDescription>
              ) : null}
            </Field>
          </div>

          <Controller
            control={control}
            name="workType"
            render={({ field }) => (
              <FieldSet data-disabled={isPending}>
                <FieldLegend variant="label">{t("common.ishTuri")}</FieldLegend>
                <RadioGroup
                  value={field.value}
                  onValueChange={(value) => field.onChange(value as WorkType)}
                  disabled={isPending}
                  className="grid-cols-1 sm:grid-cols-2"
                >
                  {WORK_TYPES.map((type) => (
                    <label
                      key={type}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm",
                        "has-data-checked:border-primary has-data-checked:ring-1 has-data-checked:ring-primary",
                      )}
                    >
                      <RadioGroupItem value={type} className="mt-0.5" />
                      <span className="flex flex-col">
                        <span className="font-medium">{workTypeLabels(t)[type]}</span>
                        <span className="text-xs text-muted-foreground">{workTypeHints(t)[type]}</span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              </FieldSet>
            )}
          />

          <Field data-invalid={!!errors.moduleName} data-disabled={isPending}>
            <FieldLabel htmlFor="order-module">{t("orders.orderForm.modulYokiIshNomi")}</FieldLabel>
            <Input
              id="order-module"
              autoComplete="off"
              maxLength={MODULE_NAME_MAX_LENGTH}
              placeholder={t("orders.orderForm.masalanOmborModuli")}
              disabled={isPending}
              aria-invalid={!!errors.moduleName}
              {...register("moduleName")}
            />
            <FieldError errors={[errors.moduleName]} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            {canReadAmounts ? (
              <Field data-invalid={!!errors.agreedAmount} data-disabled={isPending}>
                <FieldLabel htmlFor="order-amount">{t("common.kelishilganSumma")}</FieldLabel>
                <div className="flex gap-2">
                  <Controller
                    control={control}
                    name="agreedAmount"
                    render={({ field }) => (
                      <MoneyInput
                        id="order-amount"
                        ref={field.ref}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        placeholder={t("orders.orderForm.amountExample")}
                        className="flex-1 tabular-nums"
                        disabled={isPending}
                        aria-invalid={!!errors.agreedAmount}
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name="currency"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={(value) => {
                          field.onChange(value as Currency);
                          // The server's "currency can't change" is shown under the amount.
                          if (errors.agreedAmount?.type === "server") clearErrors("agreedAmount");
                        }}
                        disabled={isPending}
                      >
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
            ) : null}

            <Field data-invalid={!!errors.soldBy} data-disabled={isPending}>
              <FieldLabel htmlFor="order-sold-by">{t("common.sotganXodim")}</FieldLabel>
              <Controller
                control={control}
                name="soldBy"
                render={({ field }) => (
                  <EmployeePicker
                    id="order-sold-by"
                    ref={field.ref}
                    value={field.value}
                    onChange={(employee) => field.onChange(employee)}
                    disabled={isPending}
                    invalid={!!errors.soldBy}
                  />
                )}
              />
              {errors.soldBy ? (
                <FieldError errors={[errors.soldBy]} />
              ) : (
                <FieldDescription>{t("orders.orderForm.mijozBilanKelishganOdam")}</FieldDescription>
              )}
            </Field>
          </div>

          {creating ? (
            <Field data-invalid={!!errors.manager} data-disabled={isPending}>
              <FieldLabel htmlFor="order-manager">
                {t("common.masulMenejer")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
              </FieldLabel>
              <Controller
                control={control}
                name="manager"
                render={({ field }) => (
                  <ManagerPicker
                    id="order-manager"
                    ref={field.ref}
                    value={field.value}
                    onChange={(manager) => field.onChange(manager)}
                    placeholder={
                      projectManager ? t("orders.orderForm.projectManagerIs", { projectManager }) : t("orders.orderForm.projectManager")
                    }
                    disabled={isPending}
                    invalid={!!errors.manager}
                  />
                )}
              />
              {errors.manager ? (
                <FieldError errors={[errors.manager]} />
              ) : (
                <FieldDescription>
                  {t("orders.orderForm.tanlanmasaLoyihaningMenejeriBoladi")}
                </FieldDescription>
              )}
            </Field>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <DateField
              label={t("common.kelishilganSana")}
              name="agreedAt"
              control={control}
              errors={errors}
              disabled={isPending}
              toYear={Number(today.slice(0, 4))}
            />
            <DateField
              label={startPlanned ? t("common.boshlanish") : t("orders.orderForm.boshlangan")}
              optional
              name="startedAt"
              control={control}
              errors={errors}
              // Cleared only while the order is new; later the status keeps it.
              clearable={startPlanned || !order?.startedAt}
              disabled={isPending}
              toYear={Number(today.slice(0, 4)) + (startPlanned ? 5 : 0)}
              hint={!startPlanned && startedAt ? t("orders.orderForm.ishBoshlangandaQoyilgan") : undefined}
            />
            <DateField
              label={t("common.muddat")}
              optional
              name="deadline"
              control={control}
              errors={errors}
              clearable
              disabled={isPending}
              toYear={Number(today.slice(0, 4)) + 5}
            />
          </div>

          {/* Set by the status; corrected here only while set. */}
          {!creating && (deliveredAt || acceptedAt) ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {order?.deliveredAt ? (
                <DateField
                  label={t("orders.orderForm.topshirilgan")}
                  name="deliveredAt"
                  control={control}
                  errors={errors}
                  disabled={isPending}
                  toYear={Number(today.slice(0, 4))}
                />
              ) : null}
              {order?.acceptedAt ? (
                <DateField
                  label={t("orders.orderForm.qabulQilingan")}
                  name="acceptedAt"
                  control={control}
                  errors={errors}
                  disabled={isPending}
                  toYear={Number(today.slice(0, 4))}
                />
              ) : null}
            </div>
          ) : null}

          <Field data-invalid={!!errors.note} data-disabled={isPending}>
            <FieldLabel htmlFor="order-note">
              {t("common.izoh")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id="order-note"
              rows={3}
              maxLength={NOTE_MAX_LENGTH}
              placeholder={t("orders.orderForm.mijozningTalablariKelishuvShartlari")}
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
        <Button
          type="submit"
          form={formId}
          disabled={isPending || (!creating && (!isDirty || isOrderLocked(order.status)))}
        >
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {creating ? t("orders.orderForm.buyurtmaniQoshish") : t("common.saqlash")}
        </Button>
      </DialogFooter>
    </>
  );
}

type DateFieldName = "agreedAt" | "startedAt" | "deadline" | "deliveredAt" | "acceptedAt";

function DateField({
  label,
  name,
  control,
  errors,
  optional,
  clearable,
  disabled,
  toYear,
  hint,
}: {
  label: string;
  name: DateFieldName;
  control: ReturnType<typeof useForm<OrderFormValues>>["control"];
  errors: FieldErrors<OrderFormValues>;
  optional?: boolean;
  clearable?: boolean;
  disabled: boolean;
  toYear: number;
  hint?: ReactNode;
}) {
  const t = useTranslations();
  const id = `order-${name}`;
  const error = errors[name];
  return (
    <Field data-invalid={!!error} data-disabled={disabled}>
      <FieldLabel htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> {" "}{t("common.ixtiyoriy")}</span> : null}
      </FieldLabel>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <DatePicker
            id={id}
            ref={field.ref}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder={t("common.dateFormat")}
            fromYear={2015}
            toYear={toYear}
            clearable={clearable}
            disabled={disabled}
            aria-invalid={!!error}
          />
        )}
      />
      {error ? (
        <FieldError errors={[error]} />
      ) : hint ? (
        <FieldDescription>{hint}</FieldDescription>
      ) : null}
    </Field>
  );
}
