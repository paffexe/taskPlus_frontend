"use client";

import { useQuery, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MANAGER_REASON_MAX_LENGTH, type PickedManager } from "@/entities/manager";
import { projectQueries, reassignProjects } from "@/entities/project";
import { PROJECTS_QUERY_KEY } from "@/shared/api";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@/shared/ui/field";
import { Textarea } from "@/shared/ui/textarea";
import type { SetClientManagerResult } from "../api/client-mutations";
import { getManagerError } from "../model/client-error";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/**
 * How many active projects of this very company (not its branches') `managerId` manages: when
 * the company's manager changes, they can move to the new one too.
 */
export function useManagerProjectCount(
  clientId: number,
  managerId: number | null,
  enabled: boolean,
): number {
  const projects = useQuery({
    ...projectQueries.list({
      clientId,
      managerId,
      archived: "false",
      sort: "id",
      order: "asc",
      page: 1,
      pageSize: 1,
    }),
    enabled: enabled && !!managerId,
  });
  return projects.data?.total ?? 0;
}

type ManagerChangeFieldsProps = {
  /** Prefix for the field ids, unique on the page. */
  idPrefix: string;
  reason: string;
  onReasonChange: (reason: string) => void;
  /** The old manager's projects here, offered to move when there are some. */
  move: { from: PickedManager; to: PickedManager; count: number } | null;
  moveChecked: boolean;
  onMoveCheckedChange: (checked: boolean) => void;
  disabled: boolean;
};

/** Shown once the manager is changed: why (kept in the history), and "move projects too". */
export function ManagerChangeFields({
  idPrefix,
  reason,
  onReasonChange,
  move,
  moveChecked,
  onMoveCheckedChange,
  disabled,
}: ManagerChangeFieldsProps) {
  const t = useTranslations();
  return (
    <>
      <Field data-disabled={disabled}>
        <FieldLabel htmlFor={`${idPrefix}-reason`}>
          {t("clients.managerChangeFields.almashtirishSababi")}{" "}<span className="font-normal text-muted-foreground">{t("common.ixtiyoriy")}</span>
        </FieldLabel>
        <Textarea
          id={`${idPrefix}-reason`}
          rows={2}
          maxLength={MANAGER_REASON_MAX_LENGTH}
          placeholder={t("clients.managerChangeFields.masalanAzizTatilgaChiqdi")}
          disabled={disabled}
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
        />
        <FieldDescription>{t("common.menejerTarixidaSaqlanadi")}</FieldDescription>
      </Field>
      {move ? (
        <FieldLabel htmlFor={`${idPrefix}-move`}>
          <Field orientation="horizontal" data-disabled={disabled}>
            <Checkbox
              id={`${idPrefix}-move`}
              checked={moveChecked}
              onCheckedChange={(value) => onMoveCheckedChange(value === true)}
              disabled={disabled}
            />
            <FieldContent>
              <FieldTitle>{t("clients.managerChangeFields.loyihalariniHamOtkazish")}</FieldTitle>
              <FieldDescription>
                {t("clients.managerChangeFields.projectsMoveNote", {
                  from: move.from.fullName,
                  count: move.count,
                  to: move.to.fullName,
                })}</FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>
      ) : null}
    </>
  );
}

/**
 * The toast after a manager change. When moving the projects failed (the manager is saved),
 * the toast offers to move them again.
 */
export function announceManagerChange(t: Translator, 
  queryClient: QueryClient,
  { card, moveError }: SetClientManagerResult,
  {
    from,
    reason,
    title,
  }: {
    /** The previous manager, for retrying the move. */
    from: PickedManager | null;
    reason?: string;
    /** Instead of "Menejer almashtirildi" (e.g. when other fields were saved too). */
    title?: string;
  },
) {
  if (moveError && from && card.manager) {
    const to = card.manager;
    const retry = async () => {
      try {
        const result = await reassignProjects({
          fromManagerId: from.id,
          toManagerId: to.id,
          clientId: card.id,
          ...(reason ? { reason } : {}),
        });
        toast.success(t("common.projectsMoved", { moved: result.moved }));
      } catch (failure) {
        toast.error(getManagerError(t, failure));
      } finally {
        await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY });
      }
    };
    toast.error(t("clients.managerChangeFields.menejerAlmashtirildiLekinLoyihalarni"), {
      duration: 15_000,
      action: { label: t("clients.managerChangeFields.qaytaUrinish"), onClick: () => void retry() },
    });
    return;
  }
  toast.success(title ?? (card.manager ? t("clients.managerChangeFields.menejerAlmashtirildi") : t("clients.managerChangeFields.menejerOlibTashlandi")));
}
