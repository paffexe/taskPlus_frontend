import { Suspense } from "react";
import { EmployeeCard, EmployeeCardSkeleton } from "./EmployeeCard";

/** Employee card screen: /employees/[id] (TZ §3.1, handoff §6). */
export function EmployeeCardPage() {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<EmployeeCardSkeleton />}>
      <EmployeeCard />
    </Suspense>
  );
}
