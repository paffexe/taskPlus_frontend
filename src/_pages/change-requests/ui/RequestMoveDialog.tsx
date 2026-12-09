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

/** What a status button says: the step, as the user takes it. */
export function moveLabel(from: RequestStatus, to: RequestStatus): string {
  if (to === "REJECTED") return "Rad etish";
  if (from === "REJECTED") return "Qayta ochish";
  if (from === "DONE") return "Qayta ishlashga qaytarish";
  return to === "DONE" ? "Bajarildi" : "Ishni boshlash";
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
  const move = useMoveRequest();
  const [pending, setPending] = useState<Pending | null>(null);
  const [open, setOpen] = useState(false);

  const start = ({ request, to }: Pending) =>
    move.mutate(
      { id: request.id, status: to },
      {
        onSuccess: () => toast.success(`Holat: ${requestStatusLabels[to]}`),
        onError: (error) => toast.error(getRequestActionError(error)),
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
          <AlertDialogTitle>Ish boshlansinmi?</AlertDialogTitle>
          <AlertDialogDescription>
            “{pending.request.title}” “{requestStatusLabels.IN_PROGRESS}” holatiga oʻtadi.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
          <AlertDialogAction onClick={() => start(pending)}>Ishni boshlash</AlertDialogAction>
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
function moveTexts({ request, to }: Pending, canUpdate: boolean) {
  const title = `“${request.title}”`;
  if (to === "DONE") {
    return {
      heading: "Bajarildi deb belgilash",
      description: canUpdate
        ? `${title}. Adashsangiz, sababini yozib ortga qaytarishingiz mumkin.`
        : `${title}. Uni faqat menejer ortga qaytara oladi.`,
      placeholder: "Masalan: hisobotdagi xato tuzatildi",
      submit: "Saqlash",
    };
  }
  if (to === "REJECTED") {
    return {
      heading: "Soʻrovni rad etish",
      description: `${title} bajarilmaydi. Keyin qayta ochish mumkin.`,
      placeholder: "Masalan: mijoz fikridan qaytdi",
      submit: "Rad etish",
    };
  }
  if (request.status === "DONE") {
    return {
      heading: "Qayta ishlashga qaytarish",
      description: `${title} yana “${requestStatusLabels.IN_PROGRESS}” boʻladi, bajarilgan sanasi oʻchiriladi.`,
      placeholder: "Masalan: mijoz xatoni yana koʻrdi",
      submit: "Qaytarish",
    };
  }
  return {
    heading: "Soʻrovni qayta ochish",
    description: `${title} “${requestStatusLabels[to]}” holatiga qaytadi.`,
    placeholder: "Masalan: mijoz yana soʻradi",
    submit: "Qayta ochish",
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
  const texts = moveTexts({ request, to }, canUpdate);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const why = reason.trim();
    const badDate = !withDate
      ? null
      : !date
        ? "Sanani tanlang"
        : date > today
          ? FUTURE_DATE_TEXT
          : date < request.receivedOn
            ? beforeDateText("receivedOn")
            : null;
    const badReason = reasonRequired && !why ? "Sababini yozing" : null;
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
          toast.success(`Holat: ${requestStatusLabels[to]}`);
          onDone();
        },
        onError: (failure) => {
          onBusyChange(false);
          // Date rules come back naming doneOn: show them on the date field.
          const dateRule =
            failure instanceof ApiError ? failure.messages.map(dateRuleError).find(Boolean) : null;
          if (withDate && dateRule) setDateError(dateRule.message);
          else setError(getRequestActionError(failure));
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
              <FieldLabel htmlFor={`${formId}-date`}>Bajarilgan sana</FieldLabel>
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
                <FieldDescription>Bugun boʻlmasa, haqiqiy sanani tanlang.</FieldDescription>
              )}
            </Field>
          ) : null}
          <Field data-invalid={!!reasonError} data-disabled={move.isPending}>
            <FieldLabel htmlFor={`${formId}-reason`}>
              {reasonRequired ? (
                "Sabab"
              ) : (
                <>
                  Izoh <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>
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
              <FieldDescription>Soʻrov tarixida saqlanadi.</FieldDescription>
            )}
          </Field>
        </FieldGroup>
      </form>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={move.isPending}>
            Bekor qilish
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
