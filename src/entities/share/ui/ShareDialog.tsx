"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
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
import { FieldGroup } from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import type { ShareSetting } from "../model/share";
import { getShareError } from "../model/share-error";
import {
  checkShareForm,
  toShareFormValues,
  type ShareFormErrors,
  type ShareFormValues,
} from "../model/share-form";
import { ShareFields, type ShareOrder } from "./ShareFields";
import { useTranslations } from "next-intl";

type ShareFormProps = {
  title: string;
  description: string;
  /** Null: an order without a share of its own. */
  setting: ShareSetting | null;
  order: ShareOrder | null;
  /** Called with checked values; a rejection is shown in the dialog. */
  onSave: (values: ShareFormValues) => Promise<unknown>;
};

/** Sets an employee's usual share, or one order's own. Starts fresh each time it opens. */
export function ShareDialog({
  open,
  onOpenChange,
  ...props
}: ShareFormProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-xl">
        <ShareForm
          key={formKey}
          {...props}
          busy={busy}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ShareForm({
  title,
  description,
  setting,
  order,
  onSave,
  busy,
  onBusyChange,
  onDone,
}: ShareFormProps & {
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const [values, setValues] = useState(() => toShareFormValues(setting));
  const [errors, setErrors] = useState<ShareFormErrors>({});
  const [failure, setFailure] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problems = checkShareForm(t, values);
    setErrors(problems);
    setFailure(null);
    if (Object.keys(problems).length > 0) return;
    onBusyChange(true);
    try {
      await onSave(values);
      toast.success(t("share.shareForm.ulushSaqlandi"));
      onDone();
    } catch (error) {
      setFailure(getShareError(t, error));
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate className="overflow-y-auto p-4">
        <FieldGroup>
          {failure ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          ) : null}
          <ShareFields
            values={values}
            onChange={(patch) => {
              setValues((current) => ({ ...current, ...patch }));
              setErrors({});
            }}
            errors={errors}
            disabled={busy}
            idPrefix={formId}
            order={order}
          />
        </FieldGroup>
      </form>
      <DialogFooter className="m-0 border-t p-4">
        <DialogClose asChild>
          <Button variant="outline" disabled={busy}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={busy}>
          {busy ? <Spinner data-icon="inline-start" /> : null}
          {t("common.saqlash")}
        </Button>
      </DialogFooter>
    </>
  );
}
