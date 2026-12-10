"use client";

import { useId, useState, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import {
  moveNeedsReason,
  requestStatusLabels,
  type RequestListItem,
  type RequestStatus,
} from "@/entities/change-request";
import { ApiError } from "@/shared/api";
import { todayDateOnly } from "@/shared/lib/format-date";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Spinner } from "@/shared/ui/spinner";
import { Textarea } from "@/shared/ui/textarea";
import { useMoveRequest } from "../api/request-mutations";
import { REASON_MAX_LENGTH } from "../config/limits";
import {
  FUTURE_DATE_TEXT,
  beforeDateText,
  dateRuleError,
  getRequestActionError,
} from "../model/request-error";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** What a status button says: the step, as the user takes it. */
export function moveLabel(t: Translator, from: RequestStatus, to: RequestStatus): string {
  if (to === "REJECTED") return t("changeRequests.requestMoveDialog.radEtish");
  if (from === "REJECTED") return t("changeRequests.requestMoveDialog.qaytaOchish");
  if (from === "DONE") return t("changeRequests.requestMoveDialog.qaytaIshlashgaQaytarish");
  return to === "DONE" ? t("changeRequests.requestMoveDialog.bajarildi") : t("changeRequests.requestMoveDialog.ishniBoshlash");
}

type MovedRequest = Pick<RequestListItem, "id" | "title" | "status" | "receivedOn">;
type Pending = { request: MovedRequest; to: RequestStatus };

/**
 * Moves a request to another status. Done asks for its date (today unless changed); rejecting,
 * sending back and reopening ask why; starting only asks to confirm, as no move undoes it.
 * Render `dialog` once; call `request` from buttons.
 */
export function useRequestMove({
  canUpdate,
}: {
  /** `change_requests.update`: may also send a done request back. */
  canUpdate: boolean;
}) {
  const t = useTranslations();
  const move = useMoveRequest();
  const [pending, setPending] = useState<Pending | null>(null);
  const [open, setOpen] = useState(false);

  const start = ({ request, to }: Pending) =>
    move.mutate(
      { id: request.id, status: to },
      {
        onSuccess: () => toast.success(t("common.statusValue", { value: requestStatusLabels(t)[to] })),
        onError: (error) => toast.error(getRequestActionError(t, error)),
      },
    );

  const hasForm =
    !!pending && (pending.to === "DONE" || moveNeedsReason(pending.request.status, pending.to));

  const dialog: ReactNode = !pending ? null : hasForm ? (
    <MoveDialog pending={pending} canUpdate={canUpdate} open={open} onOpenChange={setOpen} />
  ) : (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("changeRequests.useRequestMove.ishBoshlansinmi")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("changeRequests.useRequestMove.holatigaOtadi", { title: pending.request.title, status: requestStatusLabels(t).IN_PROGRESS })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.bekorQilish")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => start(pending)}>{t("common.ishniBoshlash")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return {
    request: (request: MovedRequest, to: RequestStatus) => {
      setPending({ request, to });
      setOpen(true);
    },
    dialog,
    /** The request being moved without a form, while it saves. */
    busyId: move.isPending ? (move.variables?.id ?? null) : null,
  };
}

function MoveDialog({
  pending,
  canUpdate,
  open,
  onOpenChange,
}: {
  pending: Pending;
  canUpdate: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <MoveForm
          key={formKey}
          {...pending}
          canUpdate={canUpdate}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

/** The dialog's words for each kind of move. */
function moveTexts(t: Translator, { request, to }: Pending, canUpdate: boolean) {
  const title = `“${request.title}”`;
  if (to === "DONE") {
    return {
      heading: t("changeRequests.requestMoveDialog.doneHeading"),
      description: canUpdate
        ? t("changeRequests.requestMoveDialog.adashsangizSababiniYozibOrtga", { title })
        : t("changeRequests.requestMoveDialog.uniFaqatMenejerOrtga", { title }),
      placeholder: t("changeRequests.requestMoveDialog.masalanHisobotdagiXatoTuzatildi"),
      submit: t("changeRequests.requestMoveDialog.doneSubmit"),
    };
  }
  if (to === "REJECTED") {
    return {
      heading: t("changeRequests.requestMoveDialog.rejectHeading"),
      description: t("changeRequests.requestMoveDialog.bajarilmaydiKeyinQaytaOchish", { title }),
      placeholder: t("changeRequests.requestMoveDialog.masalanMijozFikridanQaytdi"),
      submit: t("changeRequests.requestMoveDialog.radEtish"),
    };
  }
  if (request.status === "DONE") {
    return {
      heading: t("changeRequests.requestMoveDialog.qaytaIshlashgaQaytarish"),
      description: t("changeRequests.requestMoveDialog.yanaBoladiBajarilganSanasi", { title, status: requestStatusLabels(t).IN_PROGRESS }),
      placeholder: t("changeRequests.requestMoveDialog.masalanMijozXatoniYana"),
      submit: t("changeRequests.requestMoveDialog.sendBackSubmit"),
    };
  }
  return {
    heading: t("changeRequests.requestMoveDialog.reopenHeading"),
    description: t("changeRequests.requestMoveDialog.holatigaQaytadi", { title, value: requestStatusLabels(t)[to] }),
    placeholder: t("changeRequests.requestMoveDialog.masalanMijozYanaSoradi"),
    submit: t("changeRequests.requestMoveDialog.qaytaOchish"),
  };
}

function MoveForm({
  request,
  to,
  canUpdate,
  onBusyChange,
  onDone,
}: Pending & {
  canUpdate: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  const formId = useId();
  const move = useMoveRequest();
  const today = todayDateOnly();
  const [date, setDate] = useState(today);
  const [reason, setReason] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const withDate = to === "DONE";
  const reasonRequired = moveNeedsReason(request.status, to);
  const texts = moveTexts(t, { request, to }, canUpdate);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const why = reason.trim();
    const badDate = !withDate
      ? null
      : !date
        ? t("common.sananiTanlang")
        : date > today
          ? FUTURE_DATE_TEXT(t)
          : date < request.receivedOn
            ? beforeDateText(t, "receivedOn")
            : null;
    const badReason = reasonRequired && !why ? t("common.sababiniYozing") : null;
    setDateError(badDate);
    setReasonError(badReason);
    setError(null);
    if (badDate || badReason) return;
    onBusyChange(true);
    move.mutate(
      {
        id: request.id,
        status: to,
        ...(withDate && date !== today ? { date } : {}),
        ...(why ? { reason: why } : {}),
      },
      {
        onSuccess: () => {
          onBusyChange(false);
          toast.success(t("common.statusValue", { value: requestStatusLabels(t)[to] }));
          onDone();
        },
        onError: (failure) => {
          onBusyChange(false);
          // Date rules come back naming doneOn: show them on the date field.
          const dateRule =
            failure instanceof ApiError ? failure.messages.map((text) => dateRuleError(t, text)).find(Boolean) : null;
          if (withDate && dateRule) setDateError(dateRule.message);
          else setError(getRequestActionError(t, failure));
        },
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{texts.heading}</DialogTitle>
        <DialogDescription>{texts.description}</DialogDescription>
      </DialogHeader>
      <form id={formId} onSubmit={submit} noValidate>
        <FieldGroup>
          {error ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          {withDate ? (
            <Field data-invalid={!!dateError} data-disabled={move.isPending}>
              <FieldLabel htmlFor={`${formId}-date`}>{t("common.bajarilganSana")}</FieldLabel>
              <DatePicker
                id={`${formId}-date`}
                value={date}
                onChange={(value) => {
                  setDate(value);
                  setDateError(null);
                }}
                fromYear={2015}
                toYear={Number(today.slice(0, 4))}
                disabled={move.isPending}
                aria-invalid={!!dateError}
              />
              {dateError ? (
                <FieldError>{dateError}</FieldError>
              ) : (
                <FieldDescription>{t("changeRequests.moveForm.bugunBolmasaHaqiqiySanani")}</FieldDescription>
              )}
            </Field>
          ) : null}
          <Field data-invalid={!!reasonError} data-disabled={move.isPending}>
            <FieldLabel htmlFor={`${formId}-reason`}>
              {reasonRequired ? (
                t("common.sabab")
              ) : (
                <>
                  {t("common.izoh")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
                </>
              )}
            </FieldLabel>
            <Textarea
              id={`${formId}-reason`}
              rows={3}
              autoFocus={reasonRequired}
              maxLength={REASON_MAX_LENGTH}
              placeholder={texts.placeholder}
              disabled={move.isPending}
              aria-invalid={!!reasonError}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError(null);
              }}
            />
            {reasonError ? (
              <FieldError>{reasonError}</FieldError>
            ) : (
              <FieldDescription>{t("changeRequests.moveForm.sorovTarixidaSaqlanadi")}</FieldDescription>
            )}
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={move.isPending}>
            {t("common.bekorQilish")}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          form={formId}
          variant={to === "REJECTED" ? "destructive" : "default"}
          disabled={move.isPending}
        >
          {move.isPending ? <Spinner data-icon="inline-start" /> : null}
          {texts.submit}
        </Button>
      </DialogFooter>
    </>
  );
}
