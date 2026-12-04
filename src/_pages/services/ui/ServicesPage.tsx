import { Suspense } from "react";
import { ServicesList } from "./ServicesList";
import { ServicesTableSkeleton } from "./ServicesTable";

/**
 * Service catalogue screen (handoff §9): what the company sells, by category, with an
 * optional default price. No page title: the sidebar already names the page.
 */
export function ServicesPage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<ServicesTableSkeleton />}>
      <ServicesList />
    </Suspense>
  );
}
