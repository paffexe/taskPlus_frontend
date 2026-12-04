"use client";

import { ManagerHistoryCard } from "@/entities/manager";
import { projectQueries } from "@/entities/project";
import { useCurrentProject } from "../model/project-context";

/** "Tarix" tab (/projects/[id]/history): who was responsible for the project, and why it changed. */
export function ProjectHistory() {
  const project = useCurrentProject();
  return (
    <div className="max-w-3xl">
      <ManagerHistoryCard
        queryKey={projectQueries.detail(project.id).queryKey}
        path={`/projects/${project.id}`}
      />
    </div>
  );
}
