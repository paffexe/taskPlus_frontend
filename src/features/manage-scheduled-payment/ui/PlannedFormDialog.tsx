"use client";

import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import type { OrderSchedule, PlannedListItem } from "@/entities/scheduled-payment";
import { PAYMENT_STAGES, paymentStageLabels, type PaymentStage } from "@/entities/transaction";
import { compareMoney, formatMoney, groupDigits, type Currency } from "@/shared/lib/money";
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
import { MoneyInput } from "@/shared/ui/money-input";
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
import { useCreatePlanned, useUpdatePlanned, type UpdatePlannedDto } from "../api/schedule-mutations";
import {
  NOTE_MAX_LENGTH,
  checkPlannedForm,
  toDueDto,
  toDueValues,
  type PlannedFormErrors,
  type PlannedFormValues,
} from "../model/planned-form";
import { getDueError, getScheduleError } from "../model/schedule-error";
import { DueInput } from "./DueInput";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** The order a new planned payment is for. */
export type ScheduleOrder = { id: number; moduleName: string; agreedAt: string };

type PlannedFormProps =
  | { mode: "create"; order: ScheduleOrder; schedule: OrderSchedule }
  | { mode: "edit"; item: PlannedListItem };

/** Plans a part of the order's price (when and how much), or edits its amount, stage and note. */
export function PlannedFormDialog({
  open,
  onOpenChange,
  ...props
}: PlannedFormProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <PlannedForm
          key={formKey}
          {...props}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

/** A new one: what is left to plan, and the stage it most likely is. */
function newValues(schedule: OrderSchedule): PlannedFormValues {
  const rest = compareMoney(schedule.unplanned, "0") > 0 ? schedule.unplanned : "";
  const open = schedule.items.filter((item) => item.status !== "CANCELLED");
  // The first one, or the one that plans the rest.
  const stage: PaymentStage = open.length === 0 ? "FIRST" : rest ? "FINAL" : "INTERIM";
  return { amount: rest, stage, due: toDueValues(null), note: "" };
}

function PlannedForm(
  props: PlannedFormProps & { onBusyChange: (busy: boolean) => void; onDone: () => void },
) {
  const t = useTranslations();
  const { onBusyChange, onDone } = props;
  const formId = useId();
  const editing = props.mode === "edit" ? props.item : null;
  const orderId = props.mode === "create" ? props.order.id : props.item.order.id;
  const currency: Currency = props.mode === "create" ? props.schedule.currency : props.item.currency;
  const agreedAt = props.mode === "create" ? props.order.agreedAt : "";

  const [values, setValues] = useState<PlannedFormValues>(() =>
    editing
      ? {
          amount: editing.amount,
          stage: editing.stage,
          due: toDueValues(editing.due),
          note: editing.note ?? "",
        }
      : newValues((props as { schedule: OrderSchedule }).schedule),
  );
  const [errors, setErrors] = useState<PlannedFormErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const create = useCreatePlanned(orderId);
  const update = useUpdatePlanned(editing?.id ?? 0);
  const busy = create.isPending || update.isPending;

  const set = (patch: Partial<PlannedFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors({});
    setFailure(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problems = checkPlannedForm(t, values, { withDue: !editing, agreedAt });
    setErrors(problems);
    setFailure(null);
    if (Object.keys(problems).length > 0) return;
    const note = values.note.trim();
    const stage = values.stage as PaymentStage;
    onBusyChange(true);
    try {
      if (editing) {
        const dto: UpdatePlannedDto = {};
        if (values.amount !== editing.amount) dto.amount = values.amount;
        if (stage !== editing.stage) dto.stage = stage;
        if (note !== (editing.note ?? "")) dto.note = note || null;
        if (Object.keys(dto).length > 0) await update.mutateAsync(dto);
        toast.success(t("common.ozgarishlarSaqlandi"));
      } else {
        await create.mutateAsync({
          amount: values.amount,
          stage,
          ...toDueDto(values.due),
          ...(note ? { note } : {}),
        });
        toast.success(t("manageScheduledPayment.plannedForm.tolovRejalashtirildi"));
      }
      onDone();
    } catch (error) {
      const due = getDueError(t, error);
      if (due && !editing) setErrors({ due });
      else setFailure(getScheduleError(t, error));
    } finally {
      onBusyChange(false);
    }
  };

  const id = (name: string) => `${formId}-${name}`;
  const schedule = props.mode === "create" ? props.schedule : null;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{editing ? t("manageScheduledPayment.plannedForm.rejadagiTolovniTahrirlash") : t("manageScheduledPayment.plannedForm.tolovniRejalashtirish")}</DialogTitle>
        <DialogDescription>
          {props.mode === "create"
            ? t("manageScheduledPayment.plannedForm.mijozQachonVaQancha", { moduleName: props.order.moduleName })
            : t("manageScheduledPayment.plannedForm.muddatniMuddatniOzgartirishOrqali", { moduleName: props.item.order.moduleName })}
        </DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          {failure ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.amount} data-disabled={busy}>
              <FieldLabel htmlFor={id("amount")}>{t("manageScheduledPayment.plannedForm.summa", { currency })}</FieldLabel>
              <MoneyInput
                id={id("amount")}
                value={values.amount}
                onChange={(amount) => set({ amount })}
                className="tabular-nums"
                disabled={busy}
                aria-invalid={!!errors.amount}
                autoFocus
              />
              {errors.amount ? (
                <FieldError>{errors.amount}</FieldError>
              ) : schedule ? (
                <FieldDescription className="tabular-nums">
                  {restText(t, schedule)}
                </FieldDescription>
              ) : null}
            </Field>
            <Field data-invalid={!!errors.stage} data-disabled={busy}>
              <FieldLabel htmlFor={id("stage")}>{t("manageScheduledPayment.plannedForm.qaysiTolov")}</FieldLabel>
              <Select
                value={values.stage}
                onValueChange={(stage) => set({ stage: stage as PaymentStage })}
                disabled={busy}
              >
                <SelectTrigger id={id("stage")} className="w-full" aria-invalid={!!errors.stage}>
                  <SelectValue placeholder={t("manageScheduledPayment.plannedForm.tanlang")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PAYMENT_STAGES.map((stage) => (
                      <SelectItem key={stage} value={stage}>
                        {paymentStageLabels(t)[stage]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {errors.stage ? <FieldError>{errors.stage}</FieldError> : null}
            </Field>
          </div>
          {editing ? null : (
            <DueInput
              value={values.due}
              onChange={(due) => set({ due })}
              error={errors.due}
              disabled={busy}
            />
          )}
          <Field data-invalid={!!errors.note} data-disabled={busy}>
            <FieldLabel htmlFor={id("note")}>
              {t("common.izoh")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
            </FieldLabel>
            <Textarea
              id={id("note")}
              rows={2}
              maxLength={NOTE_MAX_LENGTH}
              placeholder={t("manageScheduledPayment.plannedForm.masalanShartnomaning4Bandi")}
              value={values.note}
              onChange={(event) => set({ note: event.target.value })}
              disabled={busy}
            />
            {errors.note ? <FieldError>{errors.note}</FieldError> : null}
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={busy}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button type="submit" form={formId} disabled={busy}>
          {busy ? <Spinner data-icon="inline-start" /> : null}
          {editing ? t("common.saqlash") : t("manageScheduledPayment.plannedForm.rejalashtirish")}
        </Button>
      </DialogFooter>
    </>
  );
}

/** "30 000 000 UZS dan 10 000 000 hali rejalashtirilmagan". */
function restText(t: Translator, { agreedAmount, unplanned, currency }: OrderSchedule): string {
  const agreed = formatMoney(agreedAmount, currency);
  if (unplanned === "0") return t("manageScheduledPayment.plannedFormDialog.toliqRejalashtirilgan", { agreed });
  if (unplanned.startsWith("-")) {
    return t("manageScheduledPayment.plannedFormDialog.danOrtiqRejalashtirilgan", { agreed, value: groupDigits(unplanned.slice(1)) });
  }
  return t("manageScheduledPayment.plannedFormDialog.danHaliRejalashtirilmagan", { agreed, unplanned: groupDigits(unplanned) });
}
