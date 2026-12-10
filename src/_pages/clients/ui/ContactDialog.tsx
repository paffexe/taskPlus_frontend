"use client";

import { useEffect, useId, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { joiResolver } from "@hookform/resolvers/joi";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { CompanyPicker } from "@/entities/client";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/spinner";
import { useCreateContact, useUpdateContact } from "../api/client-mutations";
import type { ClientRef, ContactView } from "../api/clients";
import { getContactFormError } from "../model/client-error";
import {
  CONTACT_NAME_MAX_LENGTH,
  createContactFormSchema,
  toContactFormValues,
  toCreateContactDto,
  toUpdateContactDto,
  type ContactFormValues,
} from "../model/client-form";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { TelegramInput } from "./ClientFormDialog";
import { useTranslations } from "next-intl";

const COMPANY_FIELD_ID = "contact-company";

type ContactDialogProps = {
  /** The contact's company; when adding with `pickClient`, the one picked at first (or none). */
  client: ClientRef | null;
  /** Adding from the contacts page: the company is chosen in the form. */
  pickClient?: boolean;
  /** The contact to edit; `null` adds a new one. */
  contact: ContactView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Add a contact to a client, or edit one (`clients.update`). */
export function ContactDialog({
  client,
  pickClient = false,
  contact,
  open,
  onOpenChange,
}: ContactDialogProps) {
  const t = useTranslations();
  const choosing = pickClient && !contact;
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{contact ? t("clients.contactDialog.kontaktniTahrirlash") : t("common.kontaktQoshish")}</DialogTitle>
          <DialogDescription>
            {choosing ? t("clients.contactDialog.kompaniyaVaUYerdagi") : (client?.name ?? "")}
          </DialogDescription>
        </DialogHeader>
        <ContactForm
          key={`${contact?.id ?? "new"}-${formKey}`}
          client={client}
          pickClient={choosing}
          contact={contact}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ContactForm({
  client,
  pickClient,
  contact,
  onBusyChange,
  onDone,
}: {
  client: ClientRef | null;
  pickClient: boolean;
  contact: ContactView | null;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  // The company lives outside the form values: it is the request path, not part of the body.
  const [company, setCompany] = useState<ClientRef | null>(client);
  const [companyMissing, setCompanyMissing] = useState(false);
  const createContact = useCreateContact();
  const updateContact = useUpdateContact(contact?.id ?? 0);
  const isPending = createContact.isPending || updateContact.isPending;
  const contactFormSchema = useMemo(() => createContactFormSchema(t), [t]);
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<ContactFormValues>({
    resolver: joiResolver(contactFormSchema),
    defaultValues: toContactFormValues(contact),
  });

  useEffect(() => onBusyChange(isPending), [isPending, onBusyChange]);

  // Focus the field a server error is about once the inputs are enabled again.
  const failure = createContact.error ?? updateContact.error;
  useEffect(() => {
    const field = failure ? getContactFormError(t, failure).field : undefined;
    if (field) setFocus(field);
  }, [failure, setFocus, t]);

  const onError = (error: unknown) => {
    const { field, message } = getContactFormError(t, error);
    setError(field ?? "root", { type: "server", message });
  };

  const onSubmit = handleSubmit((values) => {
    if (!contact && !company) {
      setCompanyMissing(true);
      document.getElementById(COMPANY_FIELD_ID)?.focus();
      return;
    }
    if (contact) {
      const dto = toUpdateContactDto(values, contact);
      if (Object.keys(dto).length === 0) return onDone();
      updateContact.mutate(dto, {
        onSuccess: () => {
          toast.success(t("clients.contactForm.kontaktSaqlandi"));
          onDone();
        },
        onError,
      });
    } else {
      if (!company) return;
      createContact.mutate({ clientId: company.id, dto: toCreateContactDto(values) }, {
        onSuccess: () => {
          toast.success(t("clients.contactForm.kontaktQoshildi"));
          onDone();
        },
        onError,
      });
    }
  });

  return (
    <>
      <form id={formId} onSubmit={onSubmit} noValidate>
        <FieldGroup>
          {errors.root?.message ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          ) : null}
          {pickClient ? (
            <Field data-invalid={companyMissing} data-disabled={isPending}>
              <FieldLabel htmlFor={COMPANY_FIELD_ID}>{t("common.kompaniya")}</FieldLabel>
              <CompanyPicker
                id={COMPANY_FIELD_ID}
                level="all"
                value={company}
                onChange={(value) => {
                  setCompany(value);
                  setCompanyMissing(false);
                }}
                disabled={isPending}
                invalid={companyMissing}
              />
              {companyMissing ? <FieldError>{t("clients.contactForm.kompaniyaniTanlang")}</FieldError> : null}
            </Field>
          ) : null}
          <Field data-invalid={!!errors.fullName} data-disabled={isPending}>
            <FieldLabel htmlFor="contact-name">{t("common.ismFamiliya")}</FieldLabel>
            <Input
              id="contact-name"
              autoComplete="off"
              autoFocus={!pickClient || !!company}
              maxLength={CONTACT_NAME_MAX_LENGTH}
              disabled={isPending}
              aria-invalid={!!errors.fullName}
              {...register("fullName")}
            />
            <FieldError errors={[errors.fullName]} />
          </Field>
          <Field data-invalid={!!errors.phone} data-disabled={isPending}>
            <FieldLabel htmlFor="contact-phone">{t("common.telefon")}</FieldLabel>
            <Input
              id="contact-phone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              className="tabular-nums"
              maxLength={24}
              disabled={isPending}
              aria-invalid={!!errors.phone}
              {...register("phone")}
            />
            <FieldError errors={[errors.phone]} />
          </Field>
          <Field data-invalid={!!errors.telegram} data-disabled={isPending}>
            <FieldLabel htmlFor="contact-telegram">
              {t("clients.contactForm.telegram")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <TelegramInput
              id="contact-telegram"
              disabled={isPending}
              aria-invalid={!!errors.telegram}
              {...register("telegram")}
            />
            <FieldError errors={[errors.telegram]} />
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={isPending || (!!contact && !isDirty)}>
          {isPending ? <Spinner data-icon="inline-start" /> : null}
          {contact ? t("common.saqlash") : t("common.qoshish")}
        </Button>
      </DialogFooter>
    </>
  );
}
