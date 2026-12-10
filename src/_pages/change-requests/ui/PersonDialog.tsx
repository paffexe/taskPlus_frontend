"use client";

import { useId, useState, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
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
import { REASON_MAX_LENGTH } from "../config/limits";
import { getRequestActionError } from "../model/request-error";
import { useTranslations } from "next-intl";

type PersonFormProps = {
  title: string;
  description: string;
  label: string;
  /** Under the picker. */
  hint?: ReactNode;
  reasonPlaceholder: string;
  /** Where the reason is kept. */
  reasonHint: string;
  submitLabel: string;
  /** The picker. */
  children: (props: { id: string; disabled: boolean }) => ReactNode;
  /** Someone else is picked, so there is something to save. */
  changed: boolean;
  /** Saves; a failure is shown in the dialog. */
  onSubmit: (reason: string | undefined) => Promise<unknown>;
};

/**
 * Picks a person with an optional reason: a request's assignee or its manager. The form (and
 * the caller's pick, inside `form`) starts fresh each time the dialog opens.
 */
export function PersonDialog({
  open,
  onOpenChange,
  form,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Renders a `PersonForm`. */
  form: (props: { onBusyChange: (busy: boolean) => void; onDone: () => void }) => ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <div key={formKey} className="contents">
          {form({ onBusyChange: setBusy, onDone: () => onOpenChange(false) })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PersonForm({
  title,
  description,
  label,
  hint,
  reasonPlaceholder,
  reasonHint,
  submitLabel,
  children,
  changed,
  onSubmit,
  onBusyChange,
  onDone,
}: PersonFormProps & { onBusyChange: (busy: boolean) => void; onDone: () => void }) {
  const t = useTranslations();
  const formId = useId();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!changed || pending) return;
    setError(null);
    setPending(true);
    onBusyChange(true);
    try {
      await onSubmit(reason.trim() || undefined);
      onBusyChange(false);
      onDone();
    } catch (failure) {
      onBusyChange(false);
      setPending(false);
      setError(getRequestActionError(t, failure));
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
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
            <FieldLabel htmlFor={`${formId}-person`}>{label}</FieldLabel>
            {children({ id: `${formId}-person`, disabled: pending })}
            {hint ? <FieldDescription>{hint}</FieldDescription> : null}
          </Field>
          <Field data-disabled={pending}>
            <FieldLabel htmlFor={`${formId}-reason`}>
              {t("common.sabab")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id={`${formId}-reason`}
              rows={2}
              maxLength={REASON_MAX_LENGTH}
              placeholder={reasonPlaceholder}
              disabled={pending}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <FieldDescription>{reasonHint}</FieldDescription>
          </Field>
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
          {submitLabel}
        </Button>
      </DialogFooter>
    </>
  );
}
