import { Suspense } from "react";
import { ProjectCard, ProjectCardSkeleton } from "./ProjectCard";

/** Project card screen: /projects/[id] (handoff §8). */
export function ProjectCardPage() {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<ProjectCardSkeleton />}>
      <ProjectCard />
    </Suspense>
  );
}
