import { useMutation, useQueryClient } from "@tanstack/react-query";
import { projectQueries, type ProjectStatus } from "@/entities/project";
import { PROJECTS_QUERY_KEY, apiClient } from "@/shared/api";

/** What to do with a status (handoff §8, needs `projects.manage_statuses`). */
export type StatusChange =
  | { kind: "create"; name: string; isDefault: boolean }
  | { kind: "rename"; id: number; name: string }
  | { kind: "default"; id: number }
  | { kind: "archive"; id: number }
  | { kind: "restore"; id: number }
  /** Every active status id once, first to last. */
  | { kind: "order"; ids: number[] };

function send(change: StatusChange): Promise<unknown> {
  const path = "/projects/statuses";
  const json = (method: string, url: string, body?: unknown) =>
    apiClient<unknown>(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  switch (change.kind) {
    case "create":
      return json("POST", path, change.isDefault ? { name: change.name, isDefault: true } : { name: change.name });
    case "rename":
      return json("PATCH", `${path}/${change.id}`, { name: change.name });
    case "default":
      return json("PATCH", `${path}/${change.id}`, { isDefault: true });
    case "archive":
      return json("DELETE", `${path}/${change.id}`);
    case "restore":
      return json("POST", `${path}/${change.id}/restore`);
    case "order":
      return json("PUT", `${path}/order`, { ids: change.ids });
  }
}

/** Status names show on every project: refresh all project data after a change. */
export function useStatusChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onMutate: async (change) => {
      // Reordering shows at once; the server's answer replaces it.
      if (change.kind !== "order") return;
      const key = projectQueries.statuses("false").queryKey;
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<ProjectStatus[]>(key);
      if (before) {
        const byId = new Map(before.map((status) => [status.id, status]));
        queryClient.setQueryData(
          key,
          change.ids.flatMap((id) => byId.get(id) ?? []),
        );
      }
      return { before };
    },
    onError: (_error, change, context) => {
      if (change.kind === "order" && context?.before) {
        queryClient.setQueryData(projectQueries.statuses("false").queryKey, context.before);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
  });
}
