import { isOrderLocked, type OrderCard } from "@/entities/order";
import { hasPermission } from "@/shared/auth";

/** What the user may do with this order now (UX only; the backend checks every write). */
export function orderAccess(order: OrderCard, permissions: readonly string[]) {
  // Its own archive, or an archived project / client, makes it read-only.
  const archived = !!order.archivedAt || !!order.project.archivedAt || !!order.client.archivedAt;
  const parentArchived = !!order.project.archivedAt || !!order.client.archivedAt;
  const locked = isOrderLocked(order.status);
  const canUpdate = hasPermission(permissions, "orders.update");
  return {
    archived,
    parentArchived,
    locked,
    canReadAmounts: hasPermission(permissions, "orders.read_amounts"),
    /** Status moves still work on closed and cancelled orders. */
    canMove: canUpdate && !archived,
    canEdit: canUpdate && !archived && !locked,
    canAssign: hasPermission(permissions, "orders.assign") && !archived && !locked,
    canArchive: hasPermission(permissions, "orders.archive") && !archived,
    canRestore: hasPermission(permissions, "orders.archive") && !!order.archivedAt && !parentArchived,
    canDelete: hasPermission(permissions, "orders.hard_delete") && !!order.archivedAt,
  };
}
