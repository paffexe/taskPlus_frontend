
import type { Translator } from "@/shared/i18n";/** Handoff §10: the fixed status flow of an order. */
export const ORDER_STATUSES = [
  "NEW",
  "IN_PROGRESS",
  "DELIVERED",
  "ACCEPTED",
  "CLOSED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orderStatusLabels = (t: Translator): Record<OrderStatus, string> => ({
  NEW: t("order.status.NEW"),
  IN_PROGRESS: t("order.status.IN_PROGRESS"),
  DELIVERED: t("order.status.DELIVERED"),
  ACCEPTED: t("order.status.ACCEPTED"),
  CLOSED: t("order.status.CLOSED"),
  CANCELLED: t("order.status.CANCELLED"),
});

/** Orders still being worked on or waiting to close: the list's default. */
export const OPEN_ORDER_STATUSES: readonly OrderStatus[] = [
  "NEW",
  "IN_PROGRESS",
  "DELIVERED",
  "ACCEPTED",
];

/** Not delivered yet: the ones that can be overdue. */
export const UNDELIVERED_ORDER_STATUSES: readonly OrderStatus[] = ["NEW", "IN_PROGRESS"];

/** Where each status may move (anything else → 400 `Order cannot move to this status`). */
export const orderStatusMoves: Record<OrderStatus, readonly OrderStatus[]> = {
  NEW: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["DELIVERED", "CANCELLED"],
  DELIVERED: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["CLOSED"],
  CLOSED: [],
  CANCELLED: ["NEW"],
};

export function canMoveOrder(from: OrderStatus, to: OrderStatus): boolean {
  return orderStatusMoves[from].includes(to);
}

/**
 * Moves back to an earlier step, to fix a mistake: only with `orders.revert_status` and a
 * reason. A cancelled order has none (reopening it is an ordinary move).
 */
export const orderBackMoves: Record<OrderStatus, readonly OrderStatus[]> = {
  NEW: [],
  IN_PROGRESS: ["NEW"],
  DELIVERED: ["IN_PROGRESS", "NEW"],
  ACCEPTED: ["DELIVERED", "IN_PROGRESS", "NEW"],
  CLOSED: ["ACCEPTED", "DELIVERED", "IN_PROGRESS", "NEW"],
  CANCELLED: [],
};

export function isBackMove(from: OrderStatus, to: OrderStatus): boolean {
  return orderBackMoves[from].includes(to);
}

/** Whether one ordinary move puts the old status back, so a misclick is easily put right. */
export function canUndoMove(from: OrderStatus, to: OrderStatus): boolean {
  return canMoveOrder(to, from);
}

/** Closed and cancelled orders can't be edited (status moves and archiving still work). */
export function isOrderLocked(status: OrderStatus): boolean {
  return status === "CLOSED" || status === "CANCELLED";
}

/** These moves record a date: the user may say it happened earlier than today. */
export function moveTakesDate(to: OrderStatus): to is "DELIVERED" | "ACCEPTED" {
  return to === "DELIVERED" || to === "ACCEPTED";
}

export const WORK_TYPES = ["NEW_PROJECT", "NEW_MODULE", "CHANGE", "SUPPORT"] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export const workTypeLabels = (t: Translator): Record<WorkType, string> => ({
  NEW_PROJECT: t("order.workType.NEW_PROJECT"),
  NEW_MODULE: t("order.workType.NEW_MODULE"),
  CHANGE: t("order.workType.CHANGE"),
  SUPPORT: t("order.workType.SUPPORT"),
});

export const workTypeHints = (t: Translator): Record<WorkType, string> => ({
  NEW_PROJECT: t("order.workTypeHint.NEW_PROJECT"),
  NEW_MODULE: t("order.workTypeHint.NEW_MODULE"),
  CHANGE: t("order.workTypeHint.CHANGE"),
  SUPPORT: t("order.workTypeHint.SUPPORT"),
});
