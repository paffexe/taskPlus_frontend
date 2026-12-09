"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { RequestCard } from "@/entities/change-request";
import { ManagerPicker, type PickedManager } from "@/entities/manager";
import { useReassignRequests, useSetRequestManager } from "../api/request-mutations";
import { PersonDialog, PersonForm } from "./PersonDialog";

type Target =
  /** One request. */
  | { kind: "request"; request: RequestCard }
  /** Every open request of one manager (e.g. someone who is leaving). */
  | {
      kind: "all";
      from: PickedManager;
      count: number;
      /** After the move: e.g. show the new manager's requests. */
      onMoved?: (to: PickedManager) => void;
    };

type FormProps = { onBusyChange: (busy: boolean) => void; onDone: () => void };

/** Changes a request's manager, or moves all of one manager's open requests to another. */
export function RequestManagerDialog({
  open,
  onOpenChange,
  ...target
}: Target & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <PersonDialog
      open={open}
      onOpenChange={onOpenChange}
      form={(props) =>
        target.kind === "request" ? (
          <OneRequest {...target} {...props} />
        ) : (
          <AllRequests {...target} {...props} />
        )
      }
    />
  );
}

function OneRequest({ request, ...props }: { request: RequestCard } & FormProps) {
  const save = useSetRequestManager(request.id);
  const [manager, setManager] = useState<PickedManager | null>(request.manager);
  return (
    <PersonForm
      {...props}
      title="Menejerni almashtirish"
      description={`${request.title}, ${request.project.name}`}
      label="Masʼul menejer"
      hint={`Hozir: ${request.manager.fullName}${request.manager.active ? "" : " (ishdan ketgan)"}`}
      reasonPlaceholder="Masalan: mijoz iltimosi bilan"
      reasonHint="Menejer tarixida saqlanadi."
      submitLabel="Saqlash"
      changed={!!manager && manager.id !== request.manager.id}
      onSubmit={async (reason) => {
        await save.mutateAsync({ managerId: manager!.id, reason });
        toast.success("Menejer almashtirildi");
      }}
    >
      {(field) => <ManagerPicker {...field} value={manager} onChange={setManager} />}
    </PersonForm>
  );
}

function AllRequests({
  from,
  count,
  onMoved,
  ...props
}: Omit<Extract<Target, { kind: "all" }>, "kind"> & FormProps) {
  const reassign = useReassignRequests();
  const [manager, setManager] = useState<PickedManager | null>(null);
  return (
    <PersonForm
      {...props}
      title="Soʻrovlarni boshqa menejerga oʻtkazish"
      description={`${from.fullName}ning barcha ochiq soʻrovlari (${count} ta) yangi menejerga oʻtadi. Bajarilgan, rad etilgan va arxivdagilari oʻzgarmaydi.`}
      label="Yangi menejer"
      reasonPlaceholder="Masalan: ishdan ketdi"
      reasonHint="Har bir soʻrovning tarixida saqlanadi."
      submitLabel="Oʻtkazish"
      changed={!!manager}
      onSubmit={async (reason) => {
        const { moved } = await reassign.mutateAsync({
          fromManagerId: from.id,
          toManagerId: manager!.id,
          reason,
        });
        toast.success(`${moved} ta soʻrov oʻtkazildi`);
        onMoved?.(manager!);
      }}
    >
      {(field) => (
        <ManagerPicker {...field} value={manager} onChange={setManager} excludeId={from.id} />
      )}
    </PersonForm>
  );
}
