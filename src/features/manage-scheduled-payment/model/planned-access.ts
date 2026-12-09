import type { PlannedListItem } from "@/entities/scheduled-payment";
import { hasPermission } from "@/shared/auth";

/** Why nothing can be changed while the order, project or client is archived; else null. */
export function parentArchivedReason(item: PlannedListItem): string | null {
  if (item.client.archivedAt) return "Mijoz arxivda: avval mijozni tiklang";
  if (item.project.archivedAt) return "Loyiha arxivda: avval loyihani tiklang";
  if (item.order.archivedAt) return "Buyurtma arxivda: avval uni tiklang";
  return null;
}

/** What the user may do with a planned payment now (handoff §14). */
export function plannedAccess(item: PlannedListItem, permissions: readonly string[]) {
  const parentLocked = parentArchivedReason(item) !== null;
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
