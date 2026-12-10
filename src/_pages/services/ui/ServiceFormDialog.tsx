"use client";

import { useEffect, useId, useState, useMemo } from "react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useQuery } from "@tanstack/react-query";
import { Archive, CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { serviceQueries, type ServiceCard, type ServiceListItem } from "@/entities/service";
import { settingsRoutes } from "@/shared/config";
import { CURRENCIES, type Currency } from "@/shared/lib/money";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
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
import { useCreateService, useUpdateService } from "../api/service-mutations";
import { getServiceActionError, getServiceFormError } from "../model/service-error";
import {
  SERVICE_DESCRIPTION_MAX_LENGTH,
  SERVICE_NAME_MAX_LENGTH,
  newServiceFormValues,
  createServiceFormSchema,
  toCreateServiceDto,
  toServiceFormValues,
  toUpdateServiceDto,
  type ServiceFormValues,
} from "../model/service-form";
import { CategorySelect } from "./CategorySelect";
import { useTranslations } from "next-intl";

/** What the dialog is for. */
export type ServiceDialogTarget =
  | { mode: "create"; categoryId: number | null }
  /** Edited when allowed and active; else its details, read-only. */
  | { mode: "open"; service: ServiceListItem };

type ServiceFormDialogProps = {
  target: ServiceDialogTarget;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canUpdate: boolean;
  /** `services.manage_categories`: a link to add categories when there are none. */
  canManageCategories: boolean;
};

/** "Yangi xizmat" / "Xizmatni tahrirlash". The form starts fresh each time it opens. */
export function ServiceFormDialog({
  target,
  open,
  onOpenChange,
  canUpdate,
  canManageCategories,
}: ServiceFormDialogProps) {
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-lg">
        {target.mode === "create" ? (
          <ServiceForm
            key={formKey}
            service={null}
            readOnly={false}
            initial={newServiceFormValues(target.categoryId)}
            canManageCategories={canManageCategories}
            onBusyChange={setBusy}
            onDone={() => onOpenChange(false)}
          />
        ) : (
          <ExistingService
            key={formKey}
            item={target.service}
            canUpdate={canUpdate}
            canManageCategories={canManageCategories}
            onBusyChange={setBusy}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Loads the card (the list has no description), then shows the form. */
function ExistingService({
  item,
  canUpdate,
  canManageCategories,
  onBusyChange,
  onDone,
}: {
  item: ServiceListItem;
  canUpdate: boolean;
  canManageCategories: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const card = useQuery(serviceQueries.detail(item.id));

  if (!card.data) {
    return (
      <>
        <DialogHeader className="border-b p-4 pr-12">
          <DialogTitle>{item.name}</DialogTitle>
          <DialogDescription>{item.category.name}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 p-4" aria-busy={card.isPending}>
          {card.isError ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>{t("services.existingService.xizmatniYuklabBolmadi")}</AlertTitle>
              <AlertDescription>{getServiceActionError(t, card.error)}</AlertDescription>
              <AlertAction>
                <Button size="sm" variant="outline" onClick={() => card.refetch()}>
                  {t("common.qaytaUrinish")}
                </Button>
              </AlertAction>
            </Alert>
          ) : (
            Array.from({ length: 4 }, (_, row) => <Skeleton key={row} className="h-14 w-full" />)
          )}
        </div>
        <DialogFooter className="m-0 border-t p-4">
          <DialogClose asChild>
            <Button variant="outline">{t("common.yopish")}</Button>
          </DialogClose>
        </DialogFooter>
      </>
    );
  }

  return (
    <ServiceForm
      service={card.data}
      readOnly={!canUpdate || !!card.data.archivedAt}
      initial={toServiceFormValues(card.data)}
      canManageCategories={canManageCategories}
      onBusyChange={onBusyChange}
      onDone={onDone}
    />
  );
}

function ServiceForm({
  service,
  readOnly,
  initial,
  canManageCategories,
  onBusyChange,
  onDone,
}: {
  service: ServiceCard | null;
  readOnly: boolean;
  initial: ServiceFormValues;
  canManageCategories: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const creating = !service;
  const createService = useCreateService();
  const updateService = useUpdateService(service?.id ?? 0);
  const isPending = createService.isPending || updateService.isPending;
  const locked = isPending || readOnly;
  const categories = useQuery(serviceQueries.categories());
  const noCategories = creating && categories.data?.length === 0;

  const serviceFormSchema = useMemo(() => createServiceFormSchema(t), [t]);
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<ServiceFormValues>({
    resolver: joiResolver(serviceFormSchema),
    defaultValues: initial,
  });
  const hasPrice = !!useWatch({ control, name: "price" });

  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  const failure = createService.error ?? updateService.error;
  useEffect(() => {
    const field = failure ? getServiceFormError(t, failure).field : undefined;
    if (field) setFocus(field);
  }, [failure, setFocus, t]);

  const onSubmit = handleSubmit((values) => {
    if (readOnly) return onDone();
    const onError = (error: unknown) => {
      const { field, message } = getServiceFormError(t, error);
      setError(field ?? "root", { type: "server", message });
    };
    if (service) {
      const dto = toUpdateServiceDto(values, service);
      if (Object.keys(dto).length === 0) return onDone();
      updateService.mutate(dto, {
        onSuccess: () => {
          toast.success(t("common.ozgarishlarSaqlandi"));
          onDone();
        },
        onError,
      });
      return;
    }
    createService.mutate(toCreateServiceDto(values), {
      onSuccess: () => {
        toast.success(t("services.serviceForm.xizmatQoshildi"));
        onDone();
      },
      onError,
    });
  });

  const title = creating ? t("services.serviceForm.yangiXizmat") : readOnly ? service.name : t("services.serviceForm.xizmatniTahrirlash");
  const subtitle = creating
    ? t("services.serviceForm.kompaniyaSotadiganIshTuri")
    : readOnly
      ? service.category.name
      : service.name;

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{subtitle}</DialogDescription>
      </DialogHeader>

      <form id={formId} onSubmit={onSubmit} noValidate className="overflow-y-auto p-4">
        <FieldGroup>
          {errors.root?.message ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          ) : null}
          {service?.archivedAt ? (
            <Alert>
              <Archive />
              <AlertDescription>
                {t("services.serviceForm.xizmatArxivdaBuyurtmadaTanlanmaydi")}
              </AlertDescription>
            </Alert>
          ) : null}

          <Field data-invalid={!!errors.categoryId} data-disabled={locked}>
            <FieldLabel htmlFor="service-category">{t("common.kategoriya")}</FieldLabel>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <CategorySelect
                  id="service-category"
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  current={service?.category}
                  disabled={locked}
                  invalid={!!errors.categoryId}
                />
              )}
            />
            {errors.categoryId ? (
              <FieldError errors={[errors.categoryId]} />
            ) : noCategories ? (
              <FieldDescription>
                {canManageCategories ? (
                  <>
                    {t("services.serviceForm.haliKategoriyaYoq")}{" "}<Link href={settingsRoutes.serviceCategories}>{t("services.serviceForm.kategoriyaQoshish")}</Link>
                  </>
                ) : (
                  t("services.serviceForm.haliKategoriyaYoqRahbardan")
                )}
              </FieldDescription>
            ) : null}
          </Field>

          <Field data-invalid={!!errors.name} data-disabled={locked}>
            <FieldLabel htmlFor="service-name">{t("common.nomi")}</FieldLabel>
            <Input
              id="service-name"
              autoComplete="off"
              autoFocus={!readOnly && (!creating || initial.categoryId !== null)}
              maxLength={SERVICE_NAME_MAX_LENGTH}
              placeholder={t("services.serviceForm.masalanLandingPage")}
              disabled={locked}
              aria-invalid={!!errors.name}
              {...register("name")}
            />
            {errors.name ? (
              <FieldError errors={[errors.name]} />
            ) : readOnly ? null : (
              <FieldDescription>{t("services.serviceForm.katalogdaBirXilNomli")}</FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.price} data-disabled={locked}>
            <FieldLabel htmlFor="service-price">
              {t("common.standartNarx")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <div className="flex gap-2">
              <Controller
                control={control}
                name="price"
                render={({ field }) => (
                  <MoneyInput
                    id="service-price"
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder={readOnly ? t("services.serviceForm.kelishiladi") : t("services.serviceForm.priceExample")}
                    className="flex-1 tabular-nums"
                    disabled={locked}
                    aria-invalid={!!errors.price}
                  />
                )}
              />
              {/* Read-only without a price: no currency to show. */}
              {readOnly && !hasPrice ? null : (
                <Controller
                  control={control}
                  name="currency"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(value) => field.onChange(value as Currency)}
                      disabled={locked || !hasPrice}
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
              )}
            </div>
            {errors.price ? (
              <FieldError errors={[errors.price]} />
            ) : readOnly ? null : (
              <FieldDescription>
                {t("services.serviceForm.yangiBuyurtmagaOldindanYoziladi")}
              </FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.description} data-disabled={locked}>
            <FieldLabel htmlFor="service-description">
              {t("common.tavsif")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id="service-description"
              rows={4}
              maxLength={SERVICE_DESCRIPTION_MAX_LENGTH}
              placeholder={readOnly ? t("services.serviceForm.tavsifYoq") : t("services.serviceForm.nimalarKiradiQanchaVaqt")}
              disabled={locked}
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
            {readOnly ? t("common.yopish") : t("common.bekorQilish")}
          </Button>
        </DialogClose>
        {readOnly ? null : (
          <Button
            type="submit"
            form={formId}
            disabled={isPending || noCategories || (!creating && !isDirty)}
          >
            {isPending ? <Spinner data-icon="inline-start" /> : null}
            {creating ? t("services.serviceForm.xizmatniQoshish") : t("common.saqlash")}
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
