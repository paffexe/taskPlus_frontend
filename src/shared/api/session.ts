import { queryOptions, useQuery } from "@tanstack/react-query";
import { clearAccessToken, getAccessToken, refreshAccessToken } from "@/shared/auth";
import { ApiError, apiClient } from "./client";

/** Signed-in user, exactly as GET /auth/me and POST /auth/login return it (handoff §4). */
export type AuthUserDto = {
  id: number;
  fullName: string;
  username: string;
  /** A user can have several roles. Display only — use `permissions` for UI decisions. */
  roles: string[];
  /** Effective permission keys, sorted. */
  permissions: string[];
};

export function getMe() {
  return apiClient<AuthUserDto>("/auth/me");
}

/**
 * App-start flow (handoff §4, step 1): without an access token in memory, refresh first;
 * then load /auth/me. Resolves to `null` when nobody is signed in.
 */
export async function loadSession(): Promise<AuthUserDto | null> {
  if (!getAccessToken()) {
    const token = await refreshAccessToken();
    if (!token) return null;
  }
  try {
    return await getMe();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearAccessToken();
      return null;
    }
    throw error;
  }
}

export const sessionQueries = {
  all: () => ["session"] as const,
  current: () =>
    queryOptions({
      queryKey: [...sessionQueries.all(), "current"],
      queryFn: loadSession,
      retry: false,
      staleTime: 60_000,
      // Permission/account changes apply immediately on the backend (handoff §4, step 6).
      refetchOnWindowFocus: true,
    }),
};

export type SessionStatus = "loading" | "authenticated" | "unauthenticated" | "error";

export function useSession() {
  const query = useQuery(sessionQueries.current());
  const status: SessionStatus = query.isPending
    ? "loading"
    : query.isError
      ? "error"
      : query.data
        ? "authenticated"
        : "unauthenticated";

  return {
    status,
    user: query.data ?? null,
    error: query.error,
    refetch: query.refetch,
    isRefetching: query.isRefetching,
  };
}
