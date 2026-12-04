"use client";

import { useEffect } from "react";
import { useQueries } from "@tanstack/react-query";
import { projectQueries } from "@/entities/project";
import { ApiError } from "@/shared/api";
import { projectRoute } from "@/shared/config";
import { usePinnedProjects } from "./pinned-projects";

export type PinnedProjectLink = { id: number; name: string; href: string };

/**
 * The pinned projects to show in the sidebar, with their current names (the same cached
 * request as the project page). An archived project, or one of an archived client, is left
 * out until it is restored; one that was deleted for good is unpinned.
 * `enabled`: false when the user can't read projects.
 */
export function usePinnedProjectLinks(enabled: boolean): PinnedProjectLink[] {
  const { ids, unpin } = usePinnedProjects();
  const results = useQueries({
    queries: ids.map((id) => ({ ...projectQueries.detail(id), enabled })),
  });

  const gone = ids.filter((_, index) => {
    const error = results[index]?.error;
    return error instanceof ApiError && (error.status === 404 || error.status === 400);
  });
  const goneKey = gone.join(",");
  useEffect(() => {
    if (goneKey) unpin(...goneKey.split(",").map(Number));
  }, [goneKey, unpin]);

  return results.flatMap((result) => {
    const project = result.data;
    if (!project || project.archivedAt || project.client.archivedAt) return [];
    return [{ id: project.id, name: project.name, href: projectRoute(project.id) }];
  });
}
