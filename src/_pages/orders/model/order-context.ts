"use client";

import { createContext, useContext } from "react";
import type { OrderCard } from "@/entities/order";

/** The order the workspace loaded, for its tabs (each tab is its own route). */
export const OrderContext = createContext<OrderCard | null>(null);

/** Only inside the order workspace layout, which renders tabs once the order is loaded. */
export function useCurrentOrder(): OrderCard {
  const order = useContext(OrderContext);
  if (!order) throw new Error("useCurrentOrder: outside the order workspace");
  return order;
}
