"use client";

import { useEffect, useId, useState, useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch, type FieldPath } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, PlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { CompanyPicker } from "@/entities/client";
import { ManagerPicker } from "@/entities/manager";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { clientRoute } from "@/shared/config";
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
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/shared/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useCreateClient, useSetClientManager, useUpdateClient } from "../api/client-mutations";
import type { ClientCard } from "../api/clients";
import { getClientFormError, getManagerError } from "../model/client-error";
import {
  CLIENT_NAME_MAX_LENGTH,
  CLIENT_NOTE_MAX_LENGTH,
  CONTACT_NAME_MAX_LENGTH,
  MAX_NEW_CONTACTS,
  TELEGRAM_INPUT_MAX_LENGTH,
  createClientFormSchema,
  emptyContactRow,
  inheritedManager,
  isManagerChanged,
  newClientFormValues,
  toClientFormValues,
  toCreateClientDto,
  toUpdateClientDto,
  type ClientEditTarget,
  type ClientFormValues,
  type NewBranchParent,
} from "../model/client-form";
import { useOpenCount } from "@/shared/lib/use-open-count";
import {
  ManagerChangeFields,
  announceManagerChange,
  useManagerProjectCount,
} from "./ManagerChangeFields";
import { useTranslations } from "next-intl";

type ClientFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & (
  | {
      mode: "create";
      /** Start as a branch of this company ("Filial qoʻshish" on a company card). */
      parent?: NewBranchParent | null;
      /** After saving; by default the new client's card opens. */
      onCreated?: (card: ClientCard) => void;
    }
  | { mode: "edit"; client: ClientEditTarget }
);

/** "Yangi mijoz" / "Mijozni tahrirlash" modal. The form starts fresh each time it opens. */
export function ClientFormDialog(props: ClientFormDialogProps) {
  const { open, onOpenChange, mode } = props;
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);

  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent
        className={
          mode === "create"
            ? "grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-2xl"
            : "grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-lg"
        }
      >
        {mode === "create" ? (
          <ClientForm
            key={formKey}
            mode="create"
            initial={newClientFormValues(props.parent ?? null)}
            onBusyChange={setBusy}
            onDone={(card) => {
              onOpenChange(false);
              if (card) props.onCreated?.(card);
            }}
            navigateOnCreate={!props.onCreated}
          />
        ) : (
          <ClientForm
            key={formKey}
            mode="edit"
            client={props.client}
            initial={toClientFormValues(props.client)}
            onBusyChange={setBusy}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type ClientFormProps = {
  initial: ClientFormValues;
  onBusyChange: (busy: boolean) => void;
  onDone: (card?: ClientCard) => void;
} & ({ mode: "create"; navigateOnCreate: boolean } | { mode: "edit"; client: ClientEditTarget });

function ClientForm(props: ClientFormProps) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const { initial, onBusyChange, onDone, mode } = props;
  const editing = props.mode === "edit" ? props.client : null;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const canMoveProjects = hasPermission(user?.permissions ?? [], "projects.update");
  const createClient = useCreateClient();
  const updateClient = useUpdateClient(editing?.id ?? 0);
  const setManager = useSetClientManager(editing?.id ?? 0);
  const isPending = createClient.isPending || updateClient.isPending || setManager.isPending;
  // After a save whose manager change failed: what is already saved, so it isn't sent again.
  const [saved, setSaved] = useState<ClientEditTarget | null>(null);

  const clientFormSchema = useMemo(() => createClientFormSchema(t), [t]);
  const form = useForm<ClientFormValues>({
    resolver: joiResolver(clientFormSchema),
    defaultValues: initial,
  });
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    getFieldState,
    formState: { errors, isDirty },
  } = form;
  const contacts = useFieldArray({ control, name: "contacts" });
  const kind = useWatch({ control, name: "kind" });
  const pickedManager = useWatch({ control, name: "manager" });
  const moveProjects = useWatch({ control, name: "moveProjects" });
  const managerReason = useWatch({ control, name: "managerReason" });

  // Editing: once another manager is picked, offer to move the old one's projects here too.
  const oldManager = editing?.manager ?? null;
  const managerChanged =
    !!editing && (pickedManager?.id ?? null) !== (oldManager?.id ?? null);
  const oldCount = useManagerProjectCount(
    editing?.id ?? 0,
    oldManager?.id ?? null,
    // Only asked once another manager is picked: opening the form sends nothing extra.
    canMoveProjects && managerChanged,
  );
  const move =
    canMoveProjects && managerChanged && oldManager && pickedManager && oldCount > 0
      ? { from: oldManager, to: pickedManager, count: oldCount }
      : null;

  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  // Focus the field a server error is about once the inputs are enabled again.
  // Request contact index → form row, for the last create request (empty rows aren't sent).
  const [rowOf, setRowOf] = useState<number[]>([]);
  const failure = createClient.error ?? updateClient.error;
  useEffect(() => {
    const field = failure ? getClientFormError(t, failure, rowOf).field : undefined;
    if (field) setFocus(field);
  }, [failure, rowOf, setFocus, t]);

  const showError = (field: FieldPath<ClientFormValues> | undefined, message: string) =>
    setError(field ?? "root", { type: "server", message });

  const onSubmit = handleSubmit(async (values) => {
    if (editing) {
      const base = saved ?? editing;
      const dto = toUpdateClientDto(values, base);
      const changeManager = isManagerChanged(values, editing);
      const sendFields = Object.keys(dto).length > 0;
      if (!sendFields && !changeManager) return onDone();

      // Name, note and head company: PATCH /clients/:id.
      let card: ClientCard | undefined;
      if (sendFields) {
        try {
          card = await updateClient.mutateAsync(dto);
          setSaved({ ...base, ...card, branchesCount: base.branchesCount });
        } catch (failure) {
          const { field, message } = getClientFormError(t, failure);
          return showError(field, message);
        }
      }
      // The manager has its own request: PUT /clients/:id/manager (+ moving projects).
      if (changeManager) {
        const reason = values.managerReason || undefined;
        try {
          const result = await setManager.mutateAsync({
            managerId: values.manager?.id ?? null,
            reason,
            moveProjectsFrom: move && values.moveProjects ? move.from.id : undefined,
          });
          onDone(result.card);
          announceManagerChange(t, queryClient, result, {
            from: oldManager,
            reason,
            title: sendFields ? t("common.ozgarishlarSaqlandi") : undefined,
          });
        } catch (failure) {
          const message = getManagerError(t, failure);
          showError(
            "manager",
            sendFields ? t("clients.clientForm.boshqaOzgarishlarSaqlandiLekin", { message }) : message,
          );
        }
        return;
      }
      toast.success(t("common.ozgarishlarSaqlandi"));
      onDone(card);
      return;
    }

    const { dto, rowOf: sentRows } = toCreateClientDto(values);
    setRowOf(sentRows);
    createClient.mutate(dto, {
      onSuccess: (card) => {
        toast.success(card.parent ? t("clients.clientForm.filialQoshildi") : t("clients.clientForm.mijozQoshildi"));
        onDone(card);
        if (props.mode === "create" && props.navigateOnCreate) router.push(clientRoute(card.id));
      },
      onError: (failure) => {
        const { field, message } = getClientFormError(t, failure, sentRows);
        showError(field, message);
      },
    });
  });

  // A company that has branches stays a head company (the backend refuses the move).
  const lockedHead = !!editing && !editing.parent && editing.branchesCount > 0;
  const isBranch = kind === "branch";

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>
          {editing ? t("clients.clientForm.mijozniTahrirlash") : initial.parent ? t("clients.clientForm.yangiFilial") : t("clients.clientForm.yangiMijoz")}
        </DialogTitle>
        <DialogDescription>
          {editing
            ? editing.name
            : initial.parent
              ? t("clients.clientForm.kompaniyasiningFiliali", { name: initial.parent.name })
              : t("clients.clientForm.kompaniyaYokiUningFiliali")}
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

          <FieldSet>
            <FieldLegend variant="label">{t("clients.clientForm.turi")}</FieldLegend>
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <RadioGroup
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isPending}
                  className="grid-cols-1 sm:grid-cols-2"
                >
                  <FieldLabel htmlFor="client-kind-head">
                    <Field orientation="horizontal">
                      <RadioGroupItem value="head" id="client-kind-head" />
                      <FieldContent>
                        <FieldTitle>{t("common.boshKompaniya")}</FieldTitle>
                        <FieldDescription>{t("clients.clientForm.mustaqilMijoz")}</FieldDescription>
                      </FieldContent>
                    </Field>
                  </FieldLabel>
                  <FieldLabel htmlFor="client-kind-branch">
                    <Field orientation="horizontal" data-disabled={lockedHead || undefined}>
                      <RadioGroupItem
                        value="branch"
                        id="client-kind-branch"
                        disabled={lockedHead}
                      />
                      <FieldContent>
                        <FieldTitle>{t("clients.clientForm.filial")}</FieldTitle>
                        <FieldDescription>{t("clients.clientForm.boshqaKompaniyagaTegishli")}</FieldDescription>
                      </FieldContent>
                    </Field>
                  </FieldLabel>
                </RadioGroup>
              )}
            />
            {lockedHead ? (
              <FieldDescription>
                {t("clients.clientForm.filiallariBorKompaniyaniFilialga")}
              </FieldDescription>
            ) : null}
          </FieldSet>

          {isBranch ? (
            <Field data-invalid={!!errors.parent} data-disabled={isPending}>
              <FieldLabel htmlFor="client-parent">{t("common.boshKompaniya")}</FieldLabel>
              <Controller
                control={control}
                name="parent"
                render={({ field }) => (
                  <CompanyPicker
                    id="client-parent"
                    ref={field.ref}
                    value={field.value}
                    onChange={(company, item) => {
                      field.onChange(company);
                      // A new branch takes its head company's manager until one is picked.
                      if (!editing && !getFieldState("manager").isDirty) {
                        setValue("manager", inheritedManager(item.manager));
                      }
                    }}
                    excludeId={editing?.id}
                    disabled={isPending}
                    invalid={!!errors.parent}
                  />
                )}
              />
              <FieldError errors={[errors.parent]} />
            </Field>
          ) : null}

          <Field data-invalid={!!errors.name} data-disabled={isPending}>
            <FieldLabel htmlFor="client-name">{t("common.nomi")}</FieldLabel>
            <Input
              id="client-name"
              autoComplete="off"
              autoFocus={!initial.parent || !!editing}
              maxLength={CLIENT_NAME_MAX_LENGTH}
              disabled={isPending}
              aria-invalid={!!errors.name}
              {...register("name")}
            />
            {errors.name ? (
              <FieldError errors={[errors.name]} />
            ) : (
              <FieldDescription>
                {isBranch
                  ? t("clients.clientForm.masalanChilonzorFilialiBir")
                  : t("clients.clientForm.birXilNomliIkkita")}
              </FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.manager} data-disabled={isPending}>
            <FieldLabel htmlFor="client-manager">
              {t("common.masulMenejer")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Controller
              control={control}
              name="manager"
              render={({ field }) => (
                <ManagerPicker
                  id="client-manager"
                  ref={field.ref}
                  value={field.value}
                  onChange={(manager) => field.onChange(manager)}
                  noneLabel={t("common.menejersiz")}
                  disabled={isPending}
                  invalid={!!errors.manager}
                />
              )}
            />
            {errors.manager ? (
              <FieldError errors={[errors.manager]} />
            ) : (
              <FieldDescription>
                {editing
                  ? managerChanged && oldManager
                    ? t(
                        oldManager.active
                          ? "clients.clientForm.previousManager"
                          : "clients.clientForm.previousManagerLeft",
                        { fullName: oldManager.fullName },
                      )
                    : t("clients.clientForm.almashtirilsaMenejerTarixidaSaqlanadi")
                  : isBranch
                    ? t("clients.clientForm.boshKompaniyaningMenejeriOzi")
                    : t("clients.clientForm.mijozBilanIshlaydiganXodim")}
              </FieldDescription>
            )}
          </Field>

          {managerChanged ? (
            <ManagerChangeFields
              idPrefix="client-edit-manager"
              reason={managerReason}
              onReasonChange={(reason) => setValue("managerReason", reason, { shouldDirty: true })}
              move={move}
              moveChecked={moveProjects}
              onMoveCheckedChange={(checked) => setValue("moveProjects", checked)}
              disabled={isPending}
            />
          ) : null}

          <Field data-invalid={!!errors.note} data-disabled={isPending}>
            <FieldLabel htmlFor="client-note">
              {t("common.izoh")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id="client-note"
              rows={3}
              maxLength={CLIENT_NOTE_MAX_LENGTH}
              placeholder={t("clients.clientForm.manzilIshVaqtiQanday")}
              disabled={isPending}
              aria-invalid={!!errors.note}
              {...register("note")}
            />
            <FieldError errors={[errors.note]} />
          </Field>

          {mode === "create" ? (
            <FieldSet>
              <div className="flex items-baseline justify-between gap-2">
                <FieldLegend variant="label" className="mb-0">
                  {t("common.kontaktlar")}
                </FieldLegend>
                <span className="text-xs text-muted-foreground">{t("clients.clientForm.keyinHamQoshishMumkin")}</span>
              </div>
              <div className="flex flex-col gap-3">
                <div
                  aria-hidden
                  className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1fr)_2rem] gap-2 text-xs text-muted-foreground sm:grid"
                >
                  <span>{t("common.ismFamiliya")}</span>
                  <span>{t("common.telefon")}</span>
                  <span>{t("clients.clientForm.telegram")}</span>
                </div>
                {contacts.fields.map((row, index) => {
                  const rowErrors = errors.contacts?.[index];
                  const firstError = rowErrors?.fullName ?? rowErrors?.phone ?? rowErrors?.telegram;
                  const n = index + 1;
                  return (
                    <div
                      key={row.id}
                      role="group"
                      aria-label={`${n}-kontakt`}
                      className="grid grid-cols-[minmax(0,1fr)_2rem] gap-2 border-b pb-3 last:border-b-0 last:pb-0 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1fr)_2rem] sm:border-b-0 sm:pb-0"
                    >
                      <Input
                        placeholder={t("common.ismFamiliya")}
                        aria-label={t("clients.clientForm.kontaktIsmFamiliya", { n })}
                        autoComplete="off"
                        maxLength={CONTACT_NAME_MAX_LENGTH}
                        disabled={isPending}
                        aria-invalid={!!rowErrors?.fullName}
                        {...register(`contacts.${index}.fullName`)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t("clients.clientForm.kontaktniOlibTashlash", { n })}
                        className="text-muted-foreground sm:order-last"
                        disabled={isPending}
                        onClick={() =>
                          contacts.fields.length > 1
                            ? contacts.remove(index)
                            : contacts.replace([{ ...emptyContactRow }])
                        }
                      >
                        <XIcon />
                      </Button>
                      <Input
                        type="tel"
                        inputMode="tel"
                        aria-label={t("clients.clientForm.kontaktTelefon", { n })}
                        autoComplete="off"
                        className="tabular-nums"
                        maxLength={24}
                        disabled={isPending}
                        aria-invalid={!!rowErrors?.phone}
                        {...register(`contacts.${index}.phone`)}
                      />
                      <span className="sm:hidden" />
                      <TelegramInput
                        aria-label={t("clients.clientForm.kontaktTelegram", { n })}
                        disabled={isPending}
                        aria-invalid={!!rowErrors?.telegram}
                        {...register(`contacts.${index}.telegram`)}
                      />
                      {firstError ? (
                        <FieldError
                          className="col-span-full -mt-1 text-xs sm:order-last"
                          errors={[firstError]}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {contacts.fields.length < MAX_NEW_CONTACTS ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="self-start"
                  disabled={isPending}
                  onClick={() => contacts.append({ ...emptyContactRow })}
                >
                  <PlusIcon data-icon="inline-start" />
                  {t("clients.clientForm.yanaKontakt")}
                </Button>
              ) : null}
            </FieldSet>
          ) : null}
        </FieldGroup>
      </form>

      <DialogFooter className="m-0 border-t p-4">
        <DialogClose asChild>
          <Button variant="outline" disabled={isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={isPending || (!!editing && !isDirty)}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {editing ? t("common.saqlash") : initial.parent ? t("clients.clientForm.filialniQoshish") : t("clients.clientForm.mijozniQoshish")}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Telegram username with a fixed "@" in front. */
export function TelegramInput(props: React.ComponentProps<typeof InputGroupInput>) {
  const t = useTranslations();
  return (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>@</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        placeholder={t("clients.clientForm.usernamePlaceholder")}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={TELEGRAM_INPUT_MAX_LENGTH}
        {...props}
      />
    </InputGroup>
  );
}
