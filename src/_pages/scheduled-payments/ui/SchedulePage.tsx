import { Suspense } from "react";
import { ScheduleList } from "./ScheduleList";
import { ScheduleTableSkeleton } from "./ScheduleTable";

/**
 * Payment schedule screen (handoff §14): every planned payment, owed ones first, with search,
 * filters, pages and the totals per currency. No page title: the sidebar already names it.
 */
export function SchedulePage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<ScheduleTableSkeleton />}>
      <ScheduleList />
    </Suspense>
  );
}
