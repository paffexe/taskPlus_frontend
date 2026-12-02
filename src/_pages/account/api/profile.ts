import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, sessionQueries } from "@/shared/api";

/**
 * Employee card fields the account page uses, from GET /users/:id (handoff §6). The full
 * `UserCard` has more; it moves to `entities/` when the employees page needs it too.
 */
export type ProfileDto = {
  id: number;
  fullName: string;
  phone: string | null;
  department: string | null;
  position: string | null;
};

export type UpdateProfileDto = {
  fullName: string;
  /** `null` clears the phone. */
  phone: string | null;
};

export function getProfile(userId: number) {
  return apiClient<ProfileDto>(`/users/${userId}`);
}

/** PATCH /users/:id — needs `users.update`; changing your own name and phone is allowed. */
export function updateProfile(userId: number, dto: UpdateProfileDto) {
  return apiClient<ProfileDto>(`/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });
}

export const profileQueries = {
  all: () => ["account", "profile"] as const,
  detail: (userId: number) =>
    queryOptions({
      queryKey: [...profileQueries.all(), userId],
      queryFn: () => getProfile(userId),
    }),
};

export function useUpdateProfile(userId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: UpdateProfileDto) => updateProfile(userId, dto),
    onSuccess: (profile) => {
      queryClient.setQueryData(profileQueries.detail(userId).queryKey, profile);
      // The header avatar and the summary read the session's fullName.
      return queryClient.invalidateQueries({ queryKey: sessionQueries.all() });
    },
  });
}
