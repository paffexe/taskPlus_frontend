import { Suspense } from "react";
import { CreateEmployeeDialog } from "./CreateEmployeeDialog";
import { EmployeesList } from "./EmployeesList";
import { EmployeesTableSkeleton } from "./EmployeesTable";

/**
 * Employees screen (TZ §4.1, handoff §6): list with search, filters and pages. No page title:
 * the sidebar already names the page.
 */
export function EmployeesPage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<EmployeesTableSkeleton />}>
      <EmployeesList actions={<CreateEmployeeDialog />} />
    </Suspense>
  );
}
