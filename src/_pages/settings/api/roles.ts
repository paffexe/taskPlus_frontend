import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { EMPLOYEES_QUERY_KEY, apiClient, rolesQueries, type RoleDto } from "@/shared/api";

/** POST /roles body (handoff §6). Needs `roles.create`. */
export type CreateRoleDto = {
  key: string;
  name: string;
  description?: string | null;
  permissionKeys: string[];
};

/** PATCH /roles/:id body: only what changed. Needs `roles.update`. */
export type UpdateRoleDto = { name?: string; description?: string | null };

/** Everything a role change can show: role lists, and employees' role names and permissions. */
function refreshAfterRoleChange(queryClient: QueryClient, { employees = true } = {}) {
  void queryClient.invalidateQueries({ queryKey: rolesQueries.all() });
  if (employees) void queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateRoleDto) =>
      apiClient<RoleDto>("/roles", { method: "POST", body: JSON.stringify(dto) }),
    // Nobody has a new role yet, so employees are unaffected.
    onSuccess: () => refreshAfterRoleChange(queryClient, { employees: false }),
  });
}

/** Name and description (PATCH), then the whole permission set (PUT), each only if changed. */
export type SaveRoleInput = { details?: UpdateRoleDto; permissionKeys?: string[] };

export function useSaveRole(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ details, permissionKeys }: SaveRoleInput) => {
      let role: RoleDto | undefined;
      if (details) {
        role = await apiClient<RoleDto>(`/roles/${id}`, {
          method: "PATCH",
          body: JSON.stringify(details),
        });
      }
      if (permissionKeys) {
        role = await apiClient<RoleDto>(`/roles/${id}/permissions`, {
          method: "PUT",
          body: JSON.stringify({ permissionKeys }),
        });
      }
      return role;
    },
    // Also after a failure: the name may have been saved before the permissions failed.
    onSettled: () => refreshAfterRoleChange(queryClient),
  });
}

/** Archive (`roles.archive`), restore (`roles.archive`), delete for good (`roles.hard_delete`). */
export type RoleAction = "archive" | "restore" | "delete";

export const undoRoleAction: Partial<Record<RoleAction, RoleAction>> = {
  archive: "restore",
  restore: "archive",
};

function request(id: number, action: RoleAction): Promise<unknown> {
  switch (action) {
    case "archive":
      return apiClient<void>(`/roles/${id}`, { method: "DELETE" }); // → 204
    case "restore":
      return apiClient<RoleDto>(`/roles/${id}/restore`, { method: "POST" });
    case "delete":
      return apiClient<void>(`/roles/${id}/permanent`, { method: "DELETE" }); // → 204
  }
}

/**
 * Runs the action and reloads the role lists. Not tied to a component, so "undo" in a toast
 * still works after the row has moved to the other tab.
 */
export async function performRoleAction(
  queryClient: QueryClient,
  id: number,
  action: RoleAction,
): Promise<void> {
  await request(id, action);
  // Only unassigned roles can be archived, so employees never show an archived role.
  refreshAfterRoleChange(queryClient, { employees: false });
}
