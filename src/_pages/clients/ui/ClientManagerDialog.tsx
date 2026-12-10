"use client";

import { useId, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { ManagerPicker, type PickedManager } from "@/entities/manager";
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
import { useSetClientManager } from "../api/client-mutations";
import type { ClientCard } from "../api/clients";
import { getManagerError } from "../model/client-error";
import {
  ManagerChangeFields,
  announceManagerChange,
  useManagerProjectCount,
} from "./ManagerChangeFields";
import { useTranslations } from "next-intl";

type ClientManagerDialogProps = {
  client: ClientCard;
  /** `projects.update`: may also move the old manager's projects of this client. */
  canMoveProjects: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** "Menejerni almashtirish": PUT /clients/:id/manager, and the projects if asked. */
export function ClientManagerDialog({
  client,
  canMoveProjects,
  open,
  onOpenChange,
}: ClientManagerDialogProps) {
  const [busy, setBusy] = useState(false);
  const formKey = useOpenCount(open);
  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busy) && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <ManagerForm
          key={formKey}
          client={client}
          canMoveProjects={canMoveProjects}
          onBusyChange={setBusy}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ManagerForm({
  client,
  canMoveProjects,
  onBusyChange,
  onDone,
}: {
  client: ClientCard;
  canMoveProjects: boolean;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations();
  // Unique per form: a page kept mounted in the background may hold the same form.
  const formId = useId();
  const queryClient = useQueryClient();
  const setManager = useSetClientManager(client.id);
  const current = client.manager;
  const [manager, setManagerValue] = useState<PickedManager | null>(current);
  const [reason, setReason] = useState("");
  const [moveProjects, setMoveProjects] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const changed = (manager?.id ?? null) !== (current?.id ?? null);
  // Only asked once another manager is picked.
  const oldCount = useManagerProjectCount(
    client.id,
    current?.id ?? null,
    canMoveProjects && changed,
  );
  const move =
    canMoveProjects && current && manager && changed && oldCount > 0
      ? { from: current, to: manager, count: oldCount }
      : null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!changed) return onDone();
    setError(null);
    onBusyChange(true);
    const why = reason.trim() || undefined;
    setManager.mutate(
      {
        managerId: manager?.id ?? null,
        reason: why,
        moveProjectsFrom: move && moveProjects ? move.from.id : undefined,
      },
      {
        onSuccess: (result) => {
          onBusyChange(false);
          onDone();
          announceManagerChange(t, queryClient, result, { from: current, reason: why });
        },
        onError: (failure) => {
          onBusyChange(false);
          setError(getManagerError(t, failure));
        },
      },
    );
  };

  const pending = setManager.isPending;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{current ? t("common.menejerniAlmashtirish") : t("clients.managerForm.menejerTayinlash")}</DialogTitle>
        <DialogDescription>{client.name}</DialogDescription>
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
            <FieldLabel htmlFor="client-manager-pick">{t("common.masulMenejer")}</FieldLabel>
            <ManagerPicker
              id="client-manager-pick"
              value={manager}
              onChange={setManagerValue}
              noneLabel={t("common.menejersiz")}
              disabled={pending}
            />
            {current ? (
              <FieldDescription>
                {t("common.currentPerson", { fullName: current.fullName })}{current.active ? "" : ` ${t("common.leftCompanySuffix")}`}
              </FieldDescription>
            ) : null}
          </Field>
          <ManagerChangeFields
            idPrefix="client-manager"
            reason={reason}
            onReasonChange={setReason}
            move={move}
            moveChecked={moveProjects}
            onMoveCheckedChange={setMoveProjects}
            disabled={pending}
          />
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
          {t("common.saqlash")}
        </Button>
      </DialogFooter>
    </>
  );
}
