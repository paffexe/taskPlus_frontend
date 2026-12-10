"use client";

import { useState } from "react";
import { toast } from "sonner";
import { requestStatusLabels, type RequestCard } from "@/entities/change-request";
import { EmployeePicker, type PickedEmployee } from "@/entities/employee";
import { useSetRequestAssignee } from "../api/request-mutations";
import { PersonDialog, PersonForm } from "./PersonDialog";
import { useTranslations } from "next-intl";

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
  const t = useTranslations();
  const save = useSetRequestAssignee(request.id);
  const current = request.assignee;
  const [assignee, setAssignee] = useState<PickedEmployee | null>(current);
  const changed = (assignee?.id ?? null) !== (current?.id ?? null);

  // What the pick does to the status, when it isn't obvious.
  let hint: string | undefined;
  if (changed && !assignee) {
    hint = t("changeRequests.assigneeForm.sorovHolatigaQaytadi", { received: requestStatusLabels(t).RECEIVED });
  } else if (changed && request.status === "IN_PROGRESS") {
    hint = t("changeRequests.assigneeForm.sorovHolatigaQaytadiYangi", { assigned: requestStatusLabels(t).ASSIGNED });
  } else if (current) {
    hint = `${t("common.currentPerson", { fullName: current.fullName })}${
      current.active ? "" : ` ${t("common.leftCompanySuffix")}`
    }`;
  }

  return (
    <PersonForm
      {...props}
      title={current ? t("changeRequests.assigneeForm.ijrochiniAlmashtirish") : t("changeRequests.assigneeForm.xodimgaBiriktirish")}
      description={`${request.title}, ${request.project.name}`}
      label={t("common.ijrochi")}
      hint={hint}
      reasonPlaceholder={current ? t("changeRequests.assigneeForm.masalanTatilgaChiqdi") : t("changeRequests.assigneeForm.masalanBuModulniU")}
      reasonHint={t("changeRequests.assigneeForm.sorovTarixidaSaqlanadi")}
      submitLabel={current ? t("common.saqlash") : t("common.biriktirish")}
      changed={changed}
      onSubmit={async (reason) => {
        await save.mutateAsync({ assigneeId: assignee?.id ?? null, reason });
        toast.success(
          !assignee ? t("changeRequests.assigneeForm.ijrochiOlibTashlandi") : current ? t("changeRequests.assigneeForm.ijrochiAlmashtirildi") : t("changeRequests.assigneeForm.sorovBiriktirildi"),
        );
      }}
    >
      {(field) => (
        <EmployeePicker
          {...field}
          value={assignee}
          onChange={setAssignee}
          noneLabel={current ? t("changeRequests.assigneeForm.hechKim") : undefined}
        />
      )}
    </PersonForm>
  );
}
