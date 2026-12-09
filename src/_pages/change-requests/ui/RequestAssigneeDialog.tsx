"use client";

import { useState } from "react";
import { toast } from "sonner";
import { requestStatusLabels, type RequestCard } from "@/entities/change-request";
import { EmployeePicker, type PickedEmployee } from "@/entities/employee";
import { useSetRequestAssignee } from "../api/request-mutations";
import { PersonDialog, PersonForm } from "./PersonDialog";

/** Gives the request to someone, passes it to someone else, or takes it away. */
export function RequestAssigneeDialog({
  request,
  open,
  onOpenChange,
}: {
  request: RequestCard;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <PersonDialog
      open={open}
      onOpenChange={onOpenChange}
      form={(props) => <AssigneeForm request={request} {...props} />}
    />
  );
}

function AssigneeForm({
  request,
  ...props
}: {
  request: RequestCard;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const save = useSetRequestAssignee(request.id);
  const current = request.assignee;
  const [assignee, setAssignee] = useState<PickedEmployee | null>(current);
  const changed = (assignee?.id ?? null) !== (current?.id ?? null);

  // What the pick does to the status, when it isn't obvious.
  let hint: string | undefined;
  if (changed && !assignee) {
    hint = `Soʻrov “${requestStatusLabels.RECEIVED}” holatiga qaytadi.`;
  } else if (changed && request.status === "IN_PROGRESS") {
    hint = `Soʻrov “${requestStatusLabels.ASSIGNED}” holatiga qaytadi: yangi ijrochi hali boshlamagan.`;
  } else if (current) {
    hint = `Hozir: ${current.fullName}${current.active ? "" : " (ishdan ketgan)"}`;
  }

  return (
    <PersonForm
      {...props}
      title={current ? "Ijrochini almashtirish" : "Xodimga biriktirish"}
      description={`${request.title}, ${request.project.name}`}
      label="Ijrochi"
      hint={hint}
      reasonPlaceholder={current ? "Masalan: taʼtilga chiqdi" : "Masalan: bu modulni u yozgan"}
      reasonHint="Soʻrov tarixida saqlanadi."
      submitLabel={current ? "Saqlash" : "Biriktirish"}
      changed={changed}
      onSubmit={async (reason) => {
        await save.mutateAsync({ assigneeId: assignee?.id ?? null, reason });
        toast.success(
          !assignee ? "Ijrochi olib tashlandi" : current ? "Ijrochi almashtirildi" : "Soʻrov biriktirildi",
        );
      }}
    >
      {(field) => (
        <EmployeePicker
          {...field}
          value={assignee}
          onChange={setAssignee}
          noneLabel={current ? "Hech kim" : undefined}
        />
      )}
    </PersonForm>
  );
}
