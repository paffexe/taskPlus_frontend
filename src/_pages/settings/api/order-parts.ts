import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ORDERS_QUERY_KEY, apiClient } from "@/shared/api";

/** What to do with an order part (handoff §10). */
export type PartChange =
  /** `orders.manage_parts`. */
  | { kind: "create"; name: string }
  | { kind: "rename"; id: number; name: string }
  | { kind: "archive"; id: number }
  | { kind: "restore"; id: number }
  /** Archived and never given to anyone; `orders.hard_delete`. */
  | { kind: "delete"; id: number };

function send(change: PartChange): Promise<unknown> {
  const path = "/orders/parts";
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

/** Part names show on every order's team: refresh orders after a change. */
export function useOrderPartChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY }),
  });
}
