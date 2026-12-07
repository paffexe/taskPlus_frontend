import { Suspense } from "react";
import { OrdersList } from "./OrdersList";
import { OrdersTableSkeleton } from "./OrdersTable";

/**
 * Orders screen (handoff §10): table or kanban, with search, filters and pages.
 * No page title: the sidebar already names the page.
 */
export function OrdersPage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<OrdersTableSkeleton />}>
      <OrdersList />
    </Suspense>
  );
}
