import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, currentUserQueries, type CurrentUserDto } from "@/shared/api";
import type { ProfileFormValues } from "../model/profile-form";

/** Expected contract: PATCH /users/me { fullName, phone } → CurrentUserDto (409 if phone is taken). */
export function updateProfile(values: ProfileFormValues) {
  return apiClient<CurrentUserDto>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(values),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    // The header avatar reads the same query, so it updates immediately.
    onSuccess: (user) => queryClient.setQueryData(currentUserQueries.me().queryKey, user),
  });
}
