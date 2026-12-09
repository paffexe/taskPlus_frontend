import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  projectQueries,
  reassignProjects,
  type ProjectCard,
  type ReassignManagerDto,
} from "@/entities/project";
import { reassignRequests, type ReassignRequestsDto } from "@/entities/change-request";
import { reassignOrders, type ReassignOrdersDto } from "@/entities/order";
import {
  CHANGE_REQUESTS_QUERY_KEY,
  CLIENTS_QUERY_KEY,
  ORDERS_QUERY_KEY,
  PROJECTS_QUERY_KEY,
  apiClient,
} from "@/shared/api";

/** POST /projects body. No `managerId`: the client's manager; no `statusId`: the default. */
export type CreateProjectDto = {
  clientId: number;
  name: string;
  description?: string;
  managerId?: number;
  statusId?: number;
};

/** PATCH /projects/:id body: only what changed. `description: null` clears it. */
export type UpdateProjectDto = { name?: string; description?: string | null; statusId?: number };

/**
 * Projects show in lists, cards, client cards and status counts: refresh all of it. A client
 * can't be deleted for good while it has projects, so client cards refresh too.
 */
function refreshProjects(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: CLIENTS_QUERY_KEY }),
  ]);
}

function keepCard(queryClient: QueryClient, card: ProjectCard) {
  queryClient.setQueryData(projectQueries.detail(card.id).queryKey, card);
  return refreshProjects(queryClient);
}

/** Needs `projects.create`. */
export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateProjectDto) =>
      apiClient<ProjectCard>("/projects", { method: "POST", body: JSON.stringify(dto) }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** Needs `projects.update`. */
export function useUpdateProject(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateProjectDto) =>
      apiClient<ProjectCard>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(dto) }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** PUT /projects/:id/manager — a project always has one (`null` is refused). */
export function useSetProjectManager(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ managerId, reason }: { managerId: number; reason?: string }) =>
      apiClient<ProjectCard>(`/projects/${id}/manager`, {
        method: "PUT",
        body: JSON.stringify(reason ? { managerId, reason } : { managerId }),
      }),
    onSuccess: (card) => keepCard(queryClient, card),
  });
}

/** POST /projects/reassign-manager: all (or one client's) active projects of a manager. */
export function useReassignProjects() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ReassignManagerDto) => reassignProjects(dto),
    onSettled: () => refreshProjects(queryClient),
  });
}

/** "Also move this project's open orders" on the manager form (handoff §10). */
export function useReassignProjectOrders() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ReassignOrdersDto & { projectId: number }) => reassignOrders(dto),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY }),
  });
}

/** "Also move this project's open change requests" on the manager form (handoff §13). */
export function useReassignProjectRequests() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ReassignRequestsDto & { projectId: number }) => reassignRequests(dto),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHANGE_REQUESTS_QUERY_KEY }),
  });
}

/** Archive, restore, or delete for good (archived only). */
export type ProjectAction = "archive" | "restore" | "delete";

/** Not tied to a component: also works from a row that disappears once the list reloads. */
export async function performProjectAction(
  queryClient: QueryClient,
  id: number,
  action: ProjectAction,
): Promise<void> {
  const detailKey = projectQueries.detail(id).queryKey;
  if (action === "archive") {
    await apiClient<void>(`/projects/${id}`, { method: "DELETE" });
  } else if (action === "restore") {
    const card = await apiClient<ProjectCard>(`/projects/${id}/restore`, { method: "POST" });
    queryClient.setQueryData(detailKey, card);
  } else {
    await apiClient<void>(`/projects/${id}/permanent`, { method: "DELETE" });
    queryClient.removeQueries({ queryKey: detailKey });
  }
  await refreshProjects(queryClient);
}

export function useProjectAction(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: ProjectAction) => performProjectAction(queryClient, id, action),
  });
}
