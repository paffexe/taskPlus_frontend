
import type { Translator } from "@/shared/i18n";/** Handoff §13: the fixed status flow of a change request. */
export const REQUEST_STATUSES = [
  "RECEIVED",
  "ASSIGNED",
  "IN_PROGRESS",
  "DONE",
  "REJECTED",
  "CONVERTED",
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const requestStatusLabels = (t: Translator): Record<RequestStatus, string> => ({
  RECEIVED: t("changeRequest.status.RECEIVED"),
  ASSIGNED: t("changeRequest.status.ASSIGNED"),
  IN_PROGRESS: t("changeRequest.status.IN_PROGRESS"),
  DONE: t("changeRequest.status.DONE"),
  REJECTED: t("changeRequest.status.REJECTED"),
  CONVERTED: t("changeRequest.status.CONVERTED"),
});

/** Still to be done: the list's default. Only these may change their assignee or manager. */
export const OPEN_REQUEST_STATUSES: readonly RequestStatus[] = [
  "RECEIVED",
  "ASSIGNED",
  "IN_PROGRESS",
];

export function isRequestOpen(status: RequestStatus): boolean {
  return OPEN_REQUEST_STATUSES.includes(status);
}

/** Moves the person doing the work makes on their own request. */
const OWN_MOVES: Record<RequestStatus, readonly RequestStatus[]> = {
  RECEIVED: [],
  ASSIGNED: ["IN_PROGRESS", "DONE"],
  IN_PROGRESS: ["DONE"],
  DONE: [],
  REJECTED: [],
  CONVERTED: [],
};

export function ownRequestMoves(status: RequestStatus): readonly RequestStatus[] {
  return OWN_MOVES[status];
}

/**
 * Every move of a request (`change_requests.update`). A rejected one reopens where its
 * assignee puts it. `CONVERTED` is reached only by turning the request into an order.
 */
export function requestMoves(status: RequestStatus, hasAssignee: boolean): readonly RequestStatus[] {
  switch (status) {
    case "RECEIVED":
    case "ASSIGNED":
    case "IN_PROGRESS":
      return [...OWN_MOVES[status], "REJECTED"];
    case "DONE":
      return ["IN_PROGRESS"];
    case "REJECTED":
      return [hasAssignee ? "ASSIGNED" : "RECEIVED"];
    case "CONVERTED":
      return [];
  }
}

/** Rejecting, sending back and reopening need a reason; it is kept in the history. */
export function moveNeedsReason(from: RequestStatus, to: RequestStatus): boolean {
  return to === "REJECTED" || from === "DONE" || from === "REJECTED";
}
