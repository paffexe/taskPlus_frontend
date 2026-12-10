"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { dueText, type PlannedListItem } from "@/entities/scheduled-payment";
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
import { useMoveDue } from "../api/schedule-mutations";
import {
  REASON_MAX_LENGTH,
  checkDue,
  sameDue,
  toDueDto,
  toDueValues,
  type DueValues,
} from "../model/planned-form";
import { getDueError, getScheduleError } from "../model/schedule-error";
import { DueInput } from "./DueInput";
import { useTranslations } from "next-intl";

/** Moves the due date (or switches between a date and "after acceptance"), with a reason. */
export function PlannedDueDialog({
  item,
  agreedAt,
  open,
  onOpenChange,
}: {
  item: PlannedListItem;
  /** The order's agreement date: the earliest due date. */
  agreedAt: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DueForm
          key={formKey}
          item={item}
          agreedAt={agreedAt}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function DueForm({
  item,
  agreedAt,
  onBusyChange,
  onDone,
}: {
  item: PlannedListItem;
  agreedAt: string;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const formId = useId();
  const move = useMoveDue(item.id);
  const [due, setDue] = useState<DueValues>(() => toDueValues(item.due));
  const [reason, setReason] = useState("");
  const [dueError, setDueError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = checkDue(t, due, agreedAt);
    setDueError(problem);
    setFailure(null);
    if (problem) return;
    if (sameDue(due, item.due)) {
      onDone();
      return;
    }
    const why = reason.trim();
    onBusyChange(true);
    try {
      await move.mutateAsync({ ...toDueDto(due), ...(why ? { reason: why } : {}) });
      toast.success(t("manageScheduledPayment.dueForm.muddatOzgartirildi"));
      onDone();
    } catch (error) {
      const dueProblem = getDueError(t, error);
      if (dueProblem) setDueError(dueProblem);
      else setFailure(getScheduleError(t, error));
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("common.muddatniOzgartirish")}</DialogTitle>
        <DialogDescription>{t("manageScheduledPayment.dueForm.hozirHarBirOzgarish", { value: dueText(t, item.due) })}</DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          {failure ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          ) : null}
          <DueInput
            value={due}
            onChange={(next) => {
              setDue(next);
              setDueError(null);
              setFailure(null);
            }}
            error={dueError ?? undefined}
            disabled={move.isPending}
          />
          <Field data-disabled={move.isPending}>
            <FieldLabel htmlFor={`${formId}-reason`}>
              {t("common.sabab")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id={`${formId}-reason`}
              rows={2}
              maxLength={REASON_MAX_LENGTH}
              placeholder={t("manageScheduledPayment.dueForm.masalanMijozBilanQayta")}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={move.isPending}
            />
            <FieldDescription>{t("manageScheduledPayment.dueForm.muddatTarixidaSaqlanadi")}</FieldDescription>
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={move.isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={move.isPending}>
          {move.isPending ? <Spinner data-icon="inline-start" /> : null}
          {t("common.saqlash")}
        </Button>
      </DialogFooter>
    </>
  );
}
