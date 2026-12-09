"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRightIcon, CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { EmployeePicker, type PickedEmployee } from "@/entities/employee";
import { OrderPicker, type PickedOrder } from "@/entities/order";
import {
  dueText,
  linkedItemOf,
  plannedTitle,
  scheduleQueries,
  type ScheduleItem,
} from "@/entities/scheduled-payment";
import {
  PAYMENT_METHODS,
  PAYMENT_STAGES,
  PaymentSplit,
  hasSplit,
  paymentMethodLabels,
  paymentStageLabels,
  transactionQueries,
  type EnteredType,
  type PaymentMethod,
  type PaymentStage,
  type PaymentSummary,
  type TransactionCard,
} from "@/entities/transaction";
import { useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import {
  CURRENCIES,
  MONEY_PATTERN,
  absMoney,
  formatMoney,
  groupDigits,
  type Currency,
} from "@/shared/lib/money";
import { formatDateOnly } from "@/shared/lib/format-date";
import { useOpenCount } from "@/shared/lib/use-open-count";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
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
import { Input } from "@/shared/ui/input";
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
import { linkToPlanned, useSaveTransaction } from "../api/transaction-mutations";
import { getTransactionError } from "../model/transaction-error";
import {
  DESCRIPTION_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  PAYER_MAX_LENGTH,
  RECEIPT_MAX_LENGTH,
  checkTransactionForm,
  newTransactionValues,
  toCreateBody,
  toTransactionValues,
  toUpdateBody,
  type TransactionFormErrors,
  type TransactionFormValues,
} from "../model/transaction-form";

const PREVIEW_DELAY_MS = 400;

const titles: Record<EnteredType, { create: string; edit: string; description: string }> = {
  INCOME: {
    create: "Yangi kirim",
    edit: "Kirimni tahrirlash",
    description: "Mijoz buyurtma uchun toʻlagan pul.",
  },
  EXPENSE: {
    create: "Yangi xarajat",
    edit: "Xarajatni tahrirlash",
    description: "Kompaniya sarflagan pul.",
  },
  PAYOUT: {
    create: "Xodimga pul berish",
    edit: "Xodimga toʻlovni tahrirlash",
    description: "Berilgan pul xodimning balansidan ayriladi.",
  },
};

type TransactionFormProps = {
  type: EnteredType;
  /** The draft to edit; none = a new one. */
  transaction?: TransactionCard;
  /** A new one for this order (it can't be changed then). */
  order?: PickedOrder;
  /** A new payout for this employee (they can't be changed then). */
  user?: PickedEmployee;
  /** A new one starts in this currency. */
  currency?: Currency;
};

/** Enters money that moved, as a draft or approved at once, or edits a draft. */
export function TransactionFormDialog({
  open,
  onOpenChange,
  ...props
}: TransactionFormProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const formKey = useOpenCount(open);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="grid max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-xl">
        <TransactionForm
          key={formKey}
          {...props}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function TransactionForm({
  type,
  transaction,
  order: presetOrder,
  user: presetUser,
  currency: presetCurrency,
  onBusyChange,
  onDone,
}: TransactionFormProps & { onBusyChange: (busy: boolean) => void; onDone: () => void }) {
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const { user: me } = useSession();
  const permissions = me?.permissions ?? [];
  const canApprove = !transaction && hasPermission(permissions, "transactions.approve");
  const [values, setValues] = useState<TransactionFormValues>(() =>
    transaction
      ? toTransactionValues(transaction)
      : newTransactionValues({ order: presetOrder, user: presetUser, currency: presetCurrency }),
  );
  const [errors, setErrors] = useState<TransactionFormErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [moreOpen, setMoreOpen] = useState(
    !!transaction && !!(transaction.payerName || transaction.receiptRef || transaction.note),
  );
  const save = useSaveTransaction(type, transaction?.id ?? null);
  const queryClient = useQueryClient();
  const [linking, setLinking] = useState(false);
  const busy = save.isPending || linking;

  const set = (patch: Partial<TransactionFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors({});
    setFailure(null);
  };

  const orderId = type === "INCOME" ? (values.order?.id ?? null) : null;
  const summary = useQuery({
    ...transactionQueries.orderSummary(orderId ?? 0),
    enabled: orderId !== null && hasPermission(permissions, "orders.read_amounts"),
    retry: false,
  });
  // What the backend would pick; shown, and sent unless changed.
  const suggestedStage: PaymentStage | "" =
    !transaction && summary.data
      ? summary.data.paymentsCount + summary.data.draftsCount === 0
        ? "FIRST"
        : "INTERIM"
      : "";
  const stage = values.stage || suggestedStage;
  const incomeCurrency = summary.data?.currency ?? values.order?.currency;

  // "Qaysi rejadagi toʻlov uchun": the order's planned payments, linked once the income is saved.
  const canLink =
    hasPermission(permissions, "payment_schedule.read") &&
    hasPermission(permissions, "payment_schedule.update");
  const schedule = useQuery({
    ...scheduleQueries.ofOrder(orderId ?? 0),
    enabled: canLink && orderId !== null,
    retry: false,
  });
  // The draft's current link, while it stays on the same order.
  const currentLink =
    transaction && schedule.data && transaction.order?.id === orderId
      ? (linkedItemOf(schedule.data, transaction.id)?.id ?? null)
      : null;
  // A pick is for one order: picking another order starts over.
  const [plannedPick, setPlannedPick] = useState<{ orderId: number; id: number | null } | null>(
    null,
  );
  const plannedId = plannedPick && plannedPick.orderId === orderId ? plannedPick.id : currentLink;
  // Cancelled by hand can't take money; the one it already has stays as a choice.
  const plannedChoices =
    schedule.data?.items.filter((item) => item.cancelledAt === null || item.id === currentLink) ??
    [];
  const pickPlanned = (item: ScheduleItem | null) => {
    if (orderId === null) return;
    setPlannedPick({ orderId, id: item?.id ?? null });
    // The planned payment says which payment this is, and what is left of it.
    if (item) {
      set({
        stage: item.stage,
        ...(values.amount === "" && item.left !== "0" ? { amount: item.left } : {}),
      });
    }
  };

  const submit = async (approve: boolean) => {
    const problems = checkTransactionForm(type, values);
    setErrors(problems);
    setFailure(null);
    if (Object.keys(problems).length > 0) return;
    setApproving(approve);
    onBusyChange(true);
    let card: TransactionCard;
    try {
      const filled = { ...values, stage };
      card = await save.mutateAsync(
        transaction
          ? toUpdateBody(type, filled, transaction)
          : toCreateBody(type, filled, approve),
      );
    } catch (error) {
      setFailure(getTransactionError(error));
      onBusyChange(false);
      return;
    }
    const saved = transaction
      ? "Oʻzgarishlar saqlandi"
      : approve
        ? "Saqlandi va tasdiqlandi"
        : "Qoralama saqlandi";
    // Saved first; a failed link leaves the income saved, with a way to try again.
    const linkChanged = plannedId !== currentLink && (plannedId !== null || !!transaction);
    if (type === "INCOME" && canLink && linkChanged) {
      setLinking(true);
      try {
        await linkToPlanned(queryClient, card.id, plannedId);
        toast.success(saved);
      } catch {
        const retry = () =>
          linkToPlanned(queryClient, card.id, plannedId).then(
            () => toast.success("Toʻlov rejaga bogʻlandi"),
            () =>
              toast.error("Yana bogʻlab boʻlmadi. Buyurtmaning toʻlov jadvalidan urinib koʻring."),
          );
        toast.error("Kirim saqlandi, lekin rejadagi toʻlovga bogʻlanmadi", {
          action: { label: "Qayta bogʻlash", onClick: () => void retry() },
          duration: 10_000,
        });
      } finally {
        setLinking(false);
      }
    } else {
      toast.success(saved);
    }
    onBusyChange(false);
    onDone();
  };

  const id = (name: string) => `${formId}-${name}`;
  const { create, edit, description } = titles[type];

  return (
    <>
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{transaction ? edit : create}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      <form
        id={formId}
        noValidate
        className="overflow-y-auto p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(false);
        }}
      >
        <FieldGroup>
          {failure ? (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          ) : null}

          {type === "PAYOUT" ? (
            <Field data-invalid={!!errors.user} data-disabled={busy}>
              <FieldLabel htmlFor={id("user")}>Xodim</FieldLabel>
              <EmployeePicker
                id={id("user")}
                value={values.user}
                onChange={(user) => set({ user })}
                disabled={busy || !!presetUser}
                invalid={!!errors.user}
              />
              <ErrorText>{errors.user}</ErrorText>
            </Field>
          ) : null}

          {type === "EXPENSE" ? (
            <Field data-invalid={!!errors.description} data-disabled={busy}>
              <FieldLabel htmlFor={id("description")}>Nima uchun</FieldLabel>
              <Input
                id={id("description")}
                placeholder="Masalan: server ijarasi"
                maxLength={DESCRIPTION_MAX_LENGTH}
                value={values.description}
                onChange={(event) => set({ description: event.target.value })}
                disabled={busy}
                aria-invalid={!!errors.description}
              />
              <ErrorText>{errors.description}</ErrorText>
            </Field>
          ) : null}

          {type !== "PAYOUT" ? (
            <Field data-invalid={!!errors.order} data-disabled={busy}>
              <FieldLabel htmlFor={id("order")}>
                Buyurtma {type === "EXPENSE" ? <Optional /> : null}
              </FieldLabel>
              <OrderPicker
                id={id("order")}
                value={values.order}
                onChange={(order) => set({ order })}
                noneLabel={type === "EXPENSE" ? "Buyurtmaga bogʻlanmagan" : undefined}
                disabled={busy || !!presetOrder}
                invalid={!!errors.order}
              />
              {errors.order ? (
                <ErrorText>{errors.order}</ErrorText>
              ) : summary.data ? (
                <FieldDescription className="tabular-nums">{owedText(summary.data)}</FieldDescription>
              ) : null}
            </Field>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.amount} data-disabled={busy}>
              <FieldLabel htmlFor={id("amount")}>
                {type === "INCOME" && incomeCurrency ? `Summa, ${incomeCurrency}` : "Summa"}
              </FieldLabel>
              <div className="flex gap-2">
                <MoneyInput
                  id={id("amount")}
                  value={values.amount}
                  onChange={(amount) => set({ amount })}
                  className="flex-1 tabular-nums"
                  disabled={busy}
                  aria-invalid={!!errors.amount}
                />
                {type === "INCOME" ? null : (
                  <Select
                    value={values.currency}
                    onValueChange={(currency) => set({ currency: currency as Currency })}
                    disabled={busy}
                  >
                    <SelectTrigger className="w-24" aria-label="Valyuta">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {CURRENCIES.map((currency) => (
                          <SelectItem key={currency} value={currency}>
                            {currency}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )}
              </div>
              <ErrorText>{errors.amount}</ErrorText>
            </Field>

            <Field data-invalid={!!errors.paidAt} data-disabled={busy}>
              <FieldLabel htmlFor={id("date")}>
                {type === "INCOME" ? "Pul kelgan vaqt" : "Pul berilgan vaqt"}
              </FieldLabel>
              <DateTimeInput
                id={id("date")}
                date={values.date}
                time={values.time}
                onChange={set}
                disabled={busy}
                invalid={!!errors.paidAt}
              />
              <ErrorText>{errors.paidAt}</ErrorText>
            </Field>

            <Field data-invalid={!!errors.method} data-disabled={busy}>
              <FieldLabel htmlFor={id("method")}>Toʻlov usuli</FieldLabel>
              <Select
                value={values.method}
                onValueChange={(method) => set({ method: method as PaymentMethod })}
                disabled={busy}
              >
                <SelectTrigger id={id("method")} className="w-full" aria-invalid={!!errors.method}>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {paymentMethodLabels[method]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <ErrorText>{errors.method}</ErrorText>
            </Field>

            {type === "INCOME" ? (
              <Field data-disabled={busy}>
                <FieldLabel htmlFor={id("stage")}>Nechanchi toʻlov</FieldLabel>
                <Select
                  value={stage}
                  onValueChange={(next) => set({ stage: next as PaymentStage })}
                  disabled={busy}
                >
                  <SelectTrigger id={id("stage")} className="w-full">
                    <SelectValue placeholder="Oʻzi aniqlanadi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {PAYMENT_STAGES.map((option) => (
                        <SelectItem key={option} value={option}>
                          {paymentStageLabels[option]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            ) : null}
          </div>

          {type === "INCOME" && canLink && plannedChoices.length > 0 ? (
            <Field data-disabled={busy}>
              <FieldLabel htmlFor={id("planned")}>
                Qaysi rejadagi toʻlov uchun <Optional />
              </FieldLabel>
              <Select
                value={plannedId === null ? NO_PLANNED : String(plannedId)}
                onValueChange={(next) =>
                  pickPlanned(
                    next === NO_PLANNED
                      ? null
                      : (plannedChoices.find((item) => String(item.id) === next) ?? null),
                  )
                }
                disabled={busy}
              >
                <SelectTrigger id={id("planned")} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={NO_PLANNED}>Bogʻlanmagan</SelectItem>
                    {plannedChoices.map((item) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {plannedOptionText(item)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Toʻlov jadvalida shu qism toʻlangan deb hisoblanadi.
              </FieldDescription>
            </Field>
          ) : null}

          {orderId !== null ? <SplitPreview orderId={orderId} amount={values.amount} /> : null}

          <Collapsible open={moreOpen} onOpenChange={setMoreOpen} className="group/more">
            <CollapsibleTrigger asChild>
              <Button type="button" variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
                <ChevronRightIcon
                  data-icon="inline-start"
                  className="transition-transform group-data-[state=open]/more:rotate-90 motion-reduce:transition-none"
                />
                {type === "INCOME"
                  ? "Qoʻshimcha: toʻlovchi, chek, kim oldi, izoh"
                  : "Qoʻshimcha: chek raqami, izoh"}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <FieldGroup className="pt-3">
                <div className="grid gap-4 sm:grid-cols-2">
                  {type === "INCOME" ? (
                    <>
                      <Field data-disabled={busy}>
                        <FieldLabel htmlFor={id("payer")}>Kim toʻladi</FieldLabel>
                        <Input
                          id={id("payer")}
                          maxLength={PAYER_MAX_LENGTH}
                          value={values.payerName}
                          onChange={(event) => set({ payerName: event.target.value })}
                          disabled={busy}
                        />
                      </Field>
                      <Field data-disabled={busy}>
                        <FieldLabel htmlFor={id("received")}>Pulni kim oldi</FieldLabel>
                        <EmployeePicker
                          id={id("received")}
                          value={values.receivedBy}
                          onChange={(receivedBy) => set({ receivedBy })}
                          noneLabel={
                            transaction ? "Koʻrsatilmagan" : me ? `${me.fullName} (siz)` : "Siz"
                          }
                          disabled={busy}
                        />
                      </Field>
                    </>
                  ) : null}
                  <Field data-disabled={busy}>
                    <FieldLabel htmlFor={id("receipt")}>Chek raqami</FieldLabel>
                    <Input
                      id={id("receipt")}
                      maxLength={RECEIPT_MAX_LENGTH}
                      value={values.receiptRef}
                      onChange={(event) => set({ receiptRef: event.target.value })}
                      disabled={busy}
                    />
                  </Field>
                </div>
                <Field data-disabled={busy}>
                  <FieldLabel htmlFor={id("note")}>Izoh</FieldLabel>
                  <Textarea
                    id={id("note")}
                    rows={2}
                    maxLength={NOTE_MAX_LENGTH}
                    value={values.note}
                    onChange={(event) => set({ note: event.target.value })}
                    disabled={busy}
                  />
                </Field>
              </FieldGroup>
            </CollapsibleContent>
          </Collapsible>
        </FieldGroup>
      </form>

      <DialogFooter className="m-0 border-t p-4">
        <DialogClose asChild>
          <Button variant="ghost" disabled={busy}>
            Bekor qilish
          </Button>
        </DialogClose>
        <Button
          type="submit"
          form={formId}
          variant={canApprove ? "outline" : "default"}
          disabled={busy}
        >
          {busy && !approving ? <Spinner data-icon="inline-start" /> : null}
          {transaction ? "Saqlash" : "Qoralama saqlash"}
        </Button>
        {canApprove ? (
          <Button type="button" disabled={busy} onClick={() => void submit(true)}>
            {busy && approving ? <Spinner data-icon="inline-start" /> : null}
            Saqlash va tasdiqlash
          </Button>
        ) : null}
      </DialogFooter>
    </>
  );
}

const NO_PLANNED = "none";

/** "Birinchi toʻlov: 4 000 000 UZS, 10.12.2026 (1 000 000 qoldi)". */
function plannedOptionText(item: ScheduleItem): string {
  // Mid-line: "qabuldan 10 kun keyin", not capitalised.
  const when = item.dueOn ? formatDateOnly(item.dueOn) : dueText(item.due).toLowerCase();
  const left = item.left !== "0" && item.left !== item.amount ? ` (${groupDigits(item.left)} qoldi)` : "";
  return `${plannedTitle(item)}: ${formatMoney(item.amount, item.currency)}, ${when}${left}`;
}

/** "30 000 000 UZS dan 22 000 000 toʻlangan, 8 000 000 qoldi". */
function owedText({ agreedAmount, paid, owed, currency }: PaymentSummary): string {
  const rest = owed.startsWith("-")
    ? `${groupDigits(absMoney(owed))} ortiqcha`
    : owed === "0"
      ? "qarz yoʻq"
      : `${groupDigits(owed)} qoldi`;
  return `${formatMoney(agreedAmount, currency)} dan ${groupDigits(paid)} toʻlangan, ${rest}`;
}

/** How the typed amount would be split, asked from the backend after a short pause. */
function SplitPreview({ orderId, amount }: { orderId: number; amount: string }) {
  const [settled, setSettled] = useState(amount);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(amount), PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [amount]);
  const valid = MONEY_PATTERN.test(settled);
  const preview = useQuery({
    ...transactionQueries.preview(orderId, settled),
    enabled: valid,
    retry: false,
  });
  if (!MONEY_PATTERN.test(amount) || !preview.data || !hasSplit(preview.data)) return null;
  const stale = settled !== amount;
  return (
    <div
      className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3.5 py-3 transition-opacity data-[stale=true]:opacity-50"
      data-stale={stale}
      aria-live="polite"
    >
      <span className="text-sm font-medium">Bu pul qanday boʻlinadi</span>
      <PaymentSplit split={preview.data} currency={preview.data.currency} orderId={orderId} />
    </div>
  );
}

/** A date and a time, side by side. */
export function DateTimeInput({
  id,
  date,
  time,
  onChange,
  disabled,
  invalid,
}: {
  id: string;
  date: string;
  time: string;
  onChange: (patch: { date?: string; time?: string }) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <div className="flex gap-2">
      <DatePicker
        id={id}
        value={date}
        onChange={(next) => onChange({ date: next })}
        toYear={new Date().getFullYear()}
        className="min-w-0 flex-1"
        disabled={disabled}
        aria-invalid={invalid || undefined}
      />
      <Input
        type="time"
        aria-label="Vaqt"
        value={time}
        onChange={(event) => onChange({ time: event.target.value.slice(0, 5) })}
        className="w-28 shrink-0 tabular-nums"
        disabled={disabled}
        aria-invalid={invalid || undefined}
      />
    </div>
  );
}

function Optional() {
  return <span className="font-normal text-muted-foreground">(ixtiyoriy)</span>;
}

function ErrorText({ children }: { children?: ReactNode }) {
  return children ? <FieldError>{children}</FieldError> : null;
}
