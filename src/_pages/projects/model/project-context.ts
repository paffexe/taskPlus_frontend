"use client";

import { createContext, useContext } from "react";
import type { ProjectCard } from "@/entities/project";

/** The project the workspace loaded, for its tabs (each tab is its own route). */
export const ProjectContext = createContext<ProjectCard | null>(null);

/** Only inside the project workspace layout, which renders tabs once the project is loaded. */
export function useCurrentProject(): ProjectCard {
  const project = useContext(ProjectContext);
  if (!project) throw new Error("useCurrentProject: outside the project workspace");
  return project;
}
