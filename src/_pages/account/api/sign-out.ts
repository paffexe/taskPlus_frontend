import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { apiClient, sessionQueries } from "@/shared/api";
import { clearAccessToken } from "@/shared/auth";
import { routes } from "@/shared/config";

/** POST /auth/logout — uses the refresh cookie, always 204, clears the cookie. */
export function logout() {
  return apiClient<void>("/auth/logout", { method: "POST" });
}

/** POST /auth/logout-all — needs the access token; ends the session on every device. */
export function logoutAll() {
  return apiClient<void>("/auth/logout-all", { method: "POST" });
}

/** Signs out (this device or all devices), then clears local state and opens the login page. */
export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (scope: "this-device" | "all-devices") => {
      if (scope === "all-devices") await logoutAll();
      // Always clear this device's cookie, even after logout-all.
      await logout();
    },
    onSuccess: () => {
      clearAccessToken();
      queryClient.removeQueries();
      queryClient.setQueryData(sessionQueries.current().queryKey, null);
      router.replace(routes.login);
    },
  });
}
