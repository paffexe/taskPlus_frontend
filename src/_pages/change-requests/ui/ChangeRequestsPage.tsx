import { Suspense } from "react";
import { RequestsList } from "./RequestsList";
import { RequestsTableSkeleton } from "./RequestsTable";

/**
 * Change requests screen (handoff §13): what clients asked to fix or add, with search, filters
 * and pages. No page title: the sidebar already names the page.
 */
export function ChangeRequestsPage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<RequestsTableSkeleton />}>
      <RequestsList />
    </Suspense>
  );
}
