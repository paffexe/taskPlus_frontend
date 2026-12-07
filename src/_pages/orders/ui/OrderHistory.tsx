"use client";

import { ManagerHistoryCard } from "@/entities/manager";
import { orderQueries } from "@/entities/order";
import { useCurrentOrder } from "../model/order-context";

/** "Tarix" tab (/orders/[id]/history): who was responsible for the order, and why it changed. */
export function OrderHistory() {
  const order = useCurrentOrder();
  return (
    <div className="max-w-3xl">
      <ManagerHistoryCard
        queryKey={orderQueries.detail(order.id).queryKey}
        path={`/orders/${order.id}`}
      />
    </div>
  );
}
