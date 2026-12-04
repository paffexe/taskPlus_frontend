import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { refreshManagerViews, usersQueries, type UserCardDto } from "./users";

/**
 * Status and archive actions on one employee (handoff §6). Deactivating, archiving and
 * deleting also end the employee's sessions on the backend.
 */
export type EmployeeAction = "deactivate" | "activate" | "archive" | "restore" | "delete";

/** The action that undoes `action`, if there is one. */
export const undoAction: Partial<Record<EmployeeAction, EmployeeAction>> = {
  deactivate: "activate",
  activate: "deactivate",
  archive: "restore",
  restore: "archive",
};

function request(id: number, action: EmployeeAction): Promise<UserCardDto | void> {
  switch (action) {
    case "deactivate":
      return apiClient<UserCardDto>(`/users/${id}/deactivate`, { method: "POST" }); // users.update
    case "activate":
      return apiClient<UserCardDto>(`/users/${id}/activate`, { method: "POST" }); // users.update
    case "archive":
      return apiClient<void>(`/users/${id}`, { method: "DELETE" }); // users.archive → 204
    case "restore":
      return apiClient<UserCardDto>(`/users/${id}/restore`, { method: "POST" }); // users.archive
    case "delete":
      return apiClient<void>(`/users/${id}/permanent`, { method: "DELETE" }); // users.hard_delete
  }
}

/**
 * Runs the action and updates the cache. Not tied to a component, so it also works from a
 * table row that disappears once the list reloads (e.g. "undo" in a toast after archiving).
 */
export async function performEmployeeAction(
  queryClient: QueryClient,
  id: number,
  action: EmployeeAction,
): Promise<void> {
  const card = await request(id, action);
  const detailKey = usersQueries.detail(id).queryKey;
  if (action === "delete") queryClient.removeQueries({ queryKey: detailKey });
  else if (card) queryClient.setQueryData(detailKey, card);
  // Archive answers 204: the card is loaded again next time it is shown.
  else void queryClient.invalidateQueries({ queryKey: detailKey });
  void queryClient.invalidateQueries({ queryKey: usersQueries.lists() });
  // Blocked or archived managers can't be picked and show as "left" on clients and projects.
  refreshManagerViews(queryClient);
}

export function useEmployeeAction(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: EmployeeAction) => performEmployeeAction(queryClient, id, action),
  });
}
