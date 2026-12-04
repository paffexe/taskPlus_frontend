import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SERVICES_QUERY_KEY, apiClient } from "@/shared/api";

/** What to do with a service category (handoff §9). */
export type CategoryChange =
  /** `services.manage_categories`. */
  | { kind: "create"; name: string }
  | { kind: "rename"; id: number; name: string }
  | { kind: "archive"; id: number }
  | { kind: "restore"; id: number }
  /** Archived and unused only; `services.hard_delete`. */
  | { kind: "delete"; id: number };

function send(change: CategoryChange): Promise<unknown> {
  const path = "/services/categories";
  const json = (method: string, url: string, body?: unknown) =>
    apiClient<unknown>(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  switch (change.kind) {
    case "create":
      return json("POST", path, { name: change.name });
    case "rename":
      return json("PATCH", `${path}/${change.id}`, { name: change.name });
    case "archive":
      return json("DELETE", `${path}/${change.id}`);
    case "restore":
      return json("POST", `${path}/${change.id}/restore`);
    case "delete":
      return json("DELETE", `${path}/${change.id}/permanent`);
  }
}

/** Category names show on every service: refresh the whole catalogue after a change. */
export function useCategoryChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSettled: () => queryClient.invalidateQueries({ queryKey: SERVICES_QUERY_KEY }),
  });
}
