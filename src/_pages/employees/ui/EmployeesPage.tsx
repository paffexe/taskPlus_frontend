import { Suspense } from "react";
import { PageHeader } from "@/shared/ui/page-header";
import { CreateEmployeeDialog } from "./CreateEmployeeDialog";
import { EmployeesList } from "./EmployeesList";
import { EmployeesTableSkeleton } from "./EmployeesTable";

/** Employees screen (TZ §4.1, handoff §6): list with search, filters and pages. */
export function EmployeesPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Xodimlar"
        description="Kompaniya xodimlari, ularning rollari va holati."
        actions={<CreateEmployeeDialog />}
      />
      {/* The list reads its filters from the URL (useSearchParams), which needs a boundary. */}
      <Suspense fallback={<EmployeesTableSkeleton />}>
        <EmployeesList />
      </Suspense>
    </div>
  );
}
