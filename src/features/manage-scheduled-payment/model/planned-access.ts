import type { PlannedListItem } from "@/entities/scheduled-payment";
import { hasPermission } from "@/shared/auth";
import type { Translator } from "@/shared/i18n";

/** Why nothing can be changed while the order, project or client is archived; else null. */
export function parentArchivedReason(t: Translator, item: PlannedListItem): string | null {
  if (item.client.archivedAt) return t("manageScheduledPayment.plannedAccess.mijozArxivdaAvvalMijozni");
  if (item.project.archivedAt) return t("manageScheduledPayment.plannedAccess.loyihaArxivdaAvvalLoyihani");
  if (item.order.archivedAt) return t("manageScheduledPayment.plannedAccess.buyurtmaArxivdaAvvalUni");
  return null;
}

/** What the user may do with a planned payment now (handoff §14). */
export function plannedAccess(t: Translator, item: PlannedListItem, permissions: readonly string[]) {
  const parentLocked = parentArchivedReason(t, item) !== null;
  const archived = !!item.archivedAt;
  const canUpdate = hasPermission(permissions, "payment_schedule.update");
  const canArchiveKey = hasPermission(permissions, "payment_schedule.archive");
  const canEdit = canUpdate && !archived && !parentLocked;
  const cancelled = item.cancelledAt !== null;
  return {
    archived,
    canEdit,
    canMoveDue: canEdit && !cancelled,
    canCancel: canEdit && !cancelled && item.status !== "PAID",
    canReopen: canEdit && cancelled,
    canArchive: canArchiveKey && !archived && !parentLocked,
    canRestore: canArchiveKey && archived && !parentLocked,
    canDelete: hasPermission(permissions, "payment_schedule.hard_delete") && archived,
  };
}

export type PlannedAccess = ReturnType<typeof plannedAccess>;
