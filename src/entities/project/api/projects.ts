import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { PROJECTS_QUERY_KEY, apiClient } from "@/shared/api";
import type { ManagerRef } from "@/entities/manager/@x/project";

/** Handoff §8. */
export type ProjectClient = {
  id: number;
  name: string;
  /** The head company of a branch. */
  parent: { id: number; name: string } | null;
  /** While the client is archived its projects count as archived and are read-only. */
  archivedAt: string | null;
};

/** One row of GET /projects. */
export type ProjectListItem = {
  id: number;
  name: string;
  client: ProjectClient;
  manager: ManagerRef;
  status: { id: number; name: string };
  createdAt: string;
  /** The project's own archive date. */
  archivedAt: string | null;
};

/** GET /projects/:id, and the answer of create, edit, manager change and restore. */
export type ProjectCard = ProjectListItem & { description: string | null; updatedAt: string };

/** One of the company's project statuses (GET /projects/statuses). */
export type ProjectStatus = {
  id: number;
  name: string;
  position: number;
  /** New projects get it when no status is picked. Exactly one is the default. */
  isDefault: boolean;
  /** Projects with it that aren't archived themselves. */
  projectsCount: number;
  archivedAt: string | null;
};

export type ArchivedFilter = "false" | "true" | "all";

export type ProjectSortField = "id" | "name" | "createdAt";

/** `?…` of GET /projects. */
export type ProjectListParams = {
  search?: string;
  /** That client's own projects (not its branches'). */
  clientId?: number | null;
  managerId?: number | null;
  statusId?: number | null;
  archived: ArchivedFilter;
  sort: ProjectSortField;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
};

export type ProjectPage = {
  items: ProjectListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** GET /projects — filtered, sorted and paged on the backend. */
export function getProjects(params: ProjectListParams) {
  const query = new URLSearchParams({
    archived: params.archived,
    sort: params.sort,
    order: params.order,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.search) query.set("search", params.search);
  if (params.clientId) query.set("clientId", String(params.clientId));
  if (params.managerId) query.set("managerId", String(params.managerId));
  if (params.statusId) query.set("statusId", String(params.statusId));
  return apiClient<ProjectPage>(`/projects?${query}`);
}

export const projectQueries = {
  all: () => PROJECTS_QUERY_KEY,
  list: (params: ProjectListParams) =>
    queryOptions({
      queryKey: [...PROJECTS_QUERY_KEY, "list", params],
      queryFn: () => getProjects(params),
      // Keep the current page on screen while the next one (or a new filter) loads.
      placeholderData: keepPreviousData,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...PROJECTS_QUERY_KEY, "detail", id],
      queryFn: () => apiClient<ProjectCard>(`/projects/${id}`),
    }),
  /** In list order. */
  statuses: (archived: ArchivedFilter = "false") =>
    queryOptions({
      queryKey: [...PROJECTS_QUERY_KEY, "statuses", archived],
      queryFn: () =>
        apiClient<ProjectStatus[]>(`/projects/statuses?${new URLSearchParams({ archived })}`),
      staleTime: 60_000,
    }),
};

/** POST /projects/reassign-manager body. */
export type ReassignManagerDto = {
  fromManagerId: number;
  toManagerId: number;
  /** Only this client's own active projects; without it, all of the person's active projects. */
  clientId?: number;
  reason?: string;
};

/** Moves active projects from one manager to another; answers how many moved. */
export function reassignProjects(dto: ReassignManagerDto) {
  return apiClient<{ moved: number }>("/projects/reassign-manager", {
    method: "POST",
    body: JSON.stringify(dto),
  });
}
