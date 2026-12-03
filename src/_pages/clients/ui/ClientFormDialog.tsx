"use client";

import { useEffect, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch, type FieldPath } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { useRouter } from "next/navigation";
import { CircleAlert, PlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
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
import { useCreateClient, useUpdateClient } from "../api/client-mutations";
import type { ClientCard, ClientRef } from "../api/clients";
import { getClientFormError } from "../model/client-error";
import {
  CLIENT_NAME_MAX_LENGTH,
  CLIENT_NOTE_MAX_LENGTH,
  CONTACT_NAME_MAX_LENGTH,
  MAX_NEW_CONTACTS,
  TELEGRAM_INPUT_MAX_LENGTH,
  clientFormSchema,
  emptyContactRow,
  newClientFormValues,
  toClientFormValues,
  toCreateClientDto,
  toUpdateClientDto,
  type ClientEditTarget,
  type ClientFormValues,
} from "../model/client-form";
import { useOpenCount } from "../lib/use-open-count";
import { ParentCompanyPicker } from "./ParentCompanyPicker";

const FORM_ID = "client-form";

type ClientFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & (
  | {
      mode: "create";
      /** Start as a branch of this company ("Filial qoʻshish" on a company card). */
      parent?: ClientRef | null;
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
  const { initial, onBusyChange, onDone, mode } = props;
  const editing = props.mode === "edit" ? props.client : null;
  const router = useRouter();
  const createClient = useCreateClient();
  const updateClient = useUpdateClient(editing?.id ?? 0);
  const isPending = createClient.isPending || updateClient.isPending;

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
    formState: { errors, isDirty },
  } = form;
  const contacts = useFieldArray({ control, name: "contacts" });
  const kind = useWatch({ control, name: "kind" });

  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  // Focus the field a server error is about once the inputs are enabled again.
  // Request contact index → form row, for the last create request (empty rows aren't sent).
  const [rowOf, setRowOf] = useState<number[]>([]);
  const failure = createClient.error ?? updateClient.error;
  useEffect(() => {
    const field = failure ? getClientFormError(failure, rowOf).field : undefined;
    if (field) setFocus(field);
  }, [failure, rowOf, setFocus]);

  const showError = (field: FieldPath<ClientFormValues> | undefined, message: string) =>
    setError(field ?? "root", { type: "server", message });

  const onSubmit = handleSubmit((values) => {
    if (editing) {
      const dto = toUpdateClientDto(values, editing);
      if (Object.keys(dto).length === 0) return onDone();
      updateClient.mutate(dto, {
        onSuccess: (card) => {
          toast.success("Oʻzgarishlar saqlandi", { description: card.name });
          onDone(card);
        },
        onError: (failure) => {
          const { field, message } = getClientFormError(failure);
          showError(field, message);
        },
      });
      return;
    }

    const { dto, rowOf: sentRows } = toCreateClientDto(values);
    setRowOf(sentRows);
    createClient.mutate(dto, {
      onSuccess: (card) => {
        const added = card.contacts.length;
        toast.success(card.parent ? "Filial qoʻshildi" : "Mijoz qoʻshildi", {
          description: added ? `${card.name}, ${added} ta kontakt` : card.name,
        });
        onDone(card);
        if (props.mode === "create" && props.navigateOnCreate) router.push(clientRoute(card.id));
      },
      onError: (failure) => {
        const { field, message } = getClientFormError(failure, sentRows);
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
          {editing ? "Mijozni tahrirlash" : initial.parent ? "Yangi filial" : "Yangi mijoz"}
        </DialogTitle>
        <DialogDescription>
          {editing
            ? editing.name
            : initial.parent
              ? `${initial.parent.name} kompaniyasining filiali`
              : "Kompaniya yoki uning filiali, va u yerda kimga murojaat qilish."}
        </DialogDescription>
      </DialogHeader>

      <form id={FORM_ID} onSubmit={onSubmit} noValidate className="overflow-y-auto p-4">
        <FieldGroup>
          {errors.root?.message ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          ) : null}

          <FieldSet>
            <FieldLegend variant="label">Turi</FieldLegend>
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
                        <FieldTitle>Bosh kompaniya</FieldTitle>
                        <FieldDescription>Mustaqil mijoz</FieldDescription>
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
                        <FieldTitle>Filial</FieldTitle>
                        <FieldDescription>Boshqa kompaniyaga tegishli</FieldDescription>
                      </FieldContent>
                    </Field>
                  </FieldLabel>
                </RadioGroup>
              )}
            />
            {lockedHead ? (
              <FieldDescription>
                Filiallari bor kompaniyani filialga aylantirib boʻlmaydi.
              </FieldDescription>
            ) : null}
          </FieldSet>

          {isBranch ? (
            <Field data-invalid={!!errors.parent} data-disabled={isPending}>
              <FieldLabel htmlFor="client-parent">Bosh kompaniya</FieldLabel>
              <Controller
                control={control}
                name="parent"
                render={({ field }) => (
                  <ParentCompanyPicker
                    id="client-parent"
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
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
            <FieldLabel htmlFor="client-name">Nomi</FieldLabel>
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
                  ? "Masalan: Chilonzor filiali. Bir kompaniyaning filiallari har xil nomlanadi."
                  : "Bir xil nomli ikkita kompaniya boʻlmaydi."}
              </FieldDescription>
            )}
          </Field>

          <Field data-invalid={!!errors.note} data-disabled={isPending}>
            <FieldLabel htmlFor="client-note">
              Izoh <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
            </FieldLabel>
            <Textarea
              id="client-note"
              rows={3}
              maxLength={CLIENT_NOTE_MAX_LENGTH}
              placeholder="Manzil, ish vaqti, qanday kelishilgan…"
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
                  Kontaktlar
                </FieldLegend>
                <span className="text-xs text-muted-foreground">Keyin ham qoʻshish mumkin</span>
              </div>
              <div className="flex flex-col gap-3">
                <div
                  aria-hidden
                  className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1fr)_2rem] gap-2 text-xs text-muted-foreground sm:grid"
                >
                  <span>Ism-familiya</span>
                  <span>Telefon</span>
                  <span>Telegram</span>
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
                        placeholder="Ism-familiya"
                        aria-label={`${n}-kontakt: ism-familiya`}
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
                        aria-label={`${n}-kontaktni olib tashlash`}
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
                        aria-label={`${n}-kontakt: telefon`}
                        autoComplete="off"
                        className="tabular-nums"
                        maxLength={24}
                        disabled={isPending}
                        aria-invalid={!!rowErrors?.phone}
                        {...register(`contacts.${index}.phone`)}
                      />
                      <span className="sm:hidden" />
                      <TelegramInput
                        aria-label={`${n}-kontakt: Telegram`}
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
                  Yana kontakt
                </Button>
              ) : null}
            </FieldSet>
          ) : null}
        </FieldGroup>
      </form>

      <DialogFooter className="m-0 border-t p-4">
        <DialogClose asChild>
          <Button variant="outline" disabled={isPending}>
            Bekor qilish
          </Button>
        </DialogClose>
        <Button type="submit" form={FORM_ID} disabled={isPending || (!!editing && !isDirty)}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {editing ? "Saqlash" : initial.parent ? "Filialni qoʻshish" : "Mijozni qoʻshish"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Telegram username with a fixed "@" in front. */
export function TelegramInput(props: React.ComponentProps<typeof InputGroupInput>) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>@</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        placeholder="username"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={TELEGRAM_INPUT_MAX_LENGTH}
        {...props}
      />
    </InputGroup>
  );
}
