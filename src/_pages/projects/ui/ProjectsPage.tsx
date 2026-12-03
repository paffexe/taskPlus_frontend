import { Suspense } from "react";
import { ProjectsList } from "./ProjectsList";
import { ProjectsTableSkeleton } from "./ProjectsTable";

/**
 * Projects screen (handoff §8): every client's projects, with search, filters and pages.
 * No page title: the sidebar already names the page.
 */
export function ProjectsPage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<ProjectsTableSkeleton />}>
      <ProjectsList />
    </Suspense>
  );
}
