import type { Due } from "@/entities/scheduled-payment";
import type { PaymentStage } from "@/entities/transaction";
import { formatDateOnly } from "@/shared/lib/format-date";
import { MONEY_PATTERN } from "@/shared/lib/money";
import type { DueDto } from "../api/schedule-mutations";
import type { Translator } from "@/shared/i18n";

/** Backend limits (handoff §14). */
export const NOTE_MAX_LENGTH = 500;
export const REASON_MAX_LENGTH = 500;
export const MAX_AFTER_ACCEPTANCE_DAYS = 365;

export type DueKind = Due["kind"];

/** The due part of a form: a date, or days after the order's acceptance. */
export type DueValues = {
  kind: DueKind;
  /** YYYY-MM-DD; "" = not picked. */
  dueOn: string;
  /** Digits as typed. */
  days: string;
};

export type PlannedFormValues = {
  /** Digits only, in the order's currency. */
  amount: string;
  stage: PaymentStage | "";
  due: DueValues;
  note: string;
};

export type PlannedFormErrors = Partial<Record<"amount" | "stage" | "due" | "note", string>>;

export function toDueValues(due: Due | null): DueValues {
  if (!due) return { kind: "DATE", dueOn: "", days: "" };
  return due.kind === "DATE"
    ? { kind: "DATE", dueOn: due.dueOn, days: "" }
    : { kind: "AFTER_ACCEPTANCE", dueOn: "", days: String(due.afterAcceptanceDays) };
}

/** Why the due part can't be sent, or null. `agreedAt`: the order's, the earliest date. */
export function checkDue(t: Translator, due: DueValues, agreedAt: string): string | null {
  if (due.kind === "DATE") {
    if (!due.dueOn) return t("manageScheduledPayment.plannedForm.sananiTanlang");
    if (due.dueOn < agreedAt) {
      return t("manageScheduledPayment.plannedForm.sanaBuyurtmaKelishilganKundan", { agreedAt: formatDateOnly(agreedAt) });
    }
    return null;
  }
  if (!/^\d{1,3}$/.test(due.days) || Number(due.days) > MAX_AFTER_ACCEPTANCE_DAYS) {
    return t("manageScheduledPayment.plannedForm.n0DanGachaKun", { maxAfterAcceptanceDays: MAX_AFTER_ACCEPTANCE_DAYS });
  }
  return null;
}

export function toDueDto(due: DueValues): DueDto {
  return due.kind === "DATE" ? { dueOn: due.dueOn } : { afterAcceptanceDays: Number(due.days) };
}

/** Whether the form's due is the one already planned. */
export function sameDue(values: DueValues, due: Due): boolean {
  return values.kind === "DATE"
    ? due.kind === "DATE" && due.dueOn === values.dueOn
    : due.kind === "AFTER_ACCEPTANCE" && due.afterAcceptanceDays === Number(values.days);
}

/** `withDue`: a new one (an edit moves the due in its own dialog). */
export function checkPlannedForm(t: Translator, 
  values: PlannedFormValues,
  { withDue, agreedAt }: { withDue: boolean; agreedAt: string },
): PlannedFormErrors {
  const errors: PlannedFormErrors = {};
  if (!MONEY_PATTERN.test(values.amount)) errors.amount = t("manageScheduledPayment.plannedForm.summaniKiriting");
  if (!values.stage) errors.stage = t("manageScheduledPayment.plannedForm.qaysiTolovliginiTanlang");
  if (withDue) {
    const due = checkDue(t, values.due, agreedAt);
    if (due) errors.due = due;
  }
  if (values.note.trim().length > NOTE_MAX_LENGTH) {
    errors.note = t("manageScheduledPayment.plannedForm.izohBelgidanOshmasin", { noteMaxLength: NOTE_MAX_LENGTH });
  }
  return errors;
}
