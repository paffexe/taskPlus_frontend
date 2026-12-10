import {
  isRequestOpen,
  ownRequestMoves,
  requestMoves,
  type RequestListItem,
  type RequestStatus,
} from "@/entities/change-request";
import { hasPermission } from "@/shared/auth";
import type { Translator } from "@/shared/i18n";

/** Turning a request into an order needs all of these. */
const CONVERT_KEYS = [
  "change_requests.update",
  "orders.create",
  "orders.read_amounts",
  "orders.assign",
] as const;

/** What the user may do with this request now (UX only; the backend checks every write). */
export function requestAccess(
  request: RequestListItem,
  permissions: readonly string[],
  userId: number | undefined,
) {
  const can = (key: string) => hasPermission(permissions, key);
  // An archived project or client makes the request read-only too.
  const parentArchived = !!request.project.archivedAt || !!request.client.archivedAt;
  const archived = !!request.archivedAt || parentArchived;
  // Once it is an order, the order carries the work.
  const writable = !archived && request.status !== "CONVERTED";
  const open = isRequestOpen(request.status);
  const mine = userId !== undefined && request.assignee?.id === userId;
  const canUpdate = can("change_requests.update");

  let moves: readonly RequestStatus[] = [];
  if (writable && canUpdate) moves = requestMoves(request.status, !!request.assignee);
  else if (writable && mine && can("change_requests.update_own_status")) {
    moves = ownRequestMoves(request.status);
  }

  return {
    archived,
    /** Assigned to the signed-in user. */
    mine,
    /** Statuses the user may move it to. */
    moves,
    /** Every move, the ones back included. */
    canUpdate,
    canEdit: canUpdate && writable,
    canSetManager: canUpdate && writable && open,
    canAssign: can("change_requests.assign") && writable && open,
    canConvert: writable && request.status !== "REJECTED" && CONVERT_KEYS.every(can),
    canArchive: can("change_requests.archive") && !archived,
    canRestore: can("change_requests.archive") && !!request.archivedAt && !parentArchived,
    canDelete: can("change_requests.hard_delete") && !!request.archivedAt,
  };
}

/** Why a parent keeps the request read-only, or null. */
export function parentArchivedReason(t: Translator, 
  request: Pick<RequestListItem, "client" | "project">,
): string | null {
  if (request.client.archivedAt) return t("changeRequests.requestAccess.mijozArxivdaAvvalUni");
  if (request.project.archivedAt) return t("changeRequests.requestAccess.loyihaArxivdaAvvalUni");
  return null;
}
