import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { EMPLOYEES_QUERY_KEY, apiClient } from "@/shared/api";
import type { SortState } from "@/shared/lib/sorting";

/** The fields of a GET /users row the login list shows (handoff §6). */
export type LoginUserDto = {
  id: number;
  fullName: string;
  username: string | null;
  hasLogin: boolean;
  department: string | null;
  position: string | null;
  status: "ACTIVE" | "INACTIVE";
  roles: { id: number; key: string; name: string }[];
};

type PageDto<T> = { items: T[]; total: number; page: number; pageSize: number };

/** The login table sorts by ID only: GET /users has no name or login order. */
export type LoginSortField = "id";

export type LoginListFilters = { search: string; sort: SortState<LoginSortField>; page: number };

export const LOGINS_PAGE_SIZE = 20;

/** GET /users without archived employees: they can't sign in until restored. */
function getLoginUsers({ search, sort, page }: LoginListFilters) {
  const query = new URLSearchParams({
    archived: "false",
    sort: sort.field,
    order: sort.order,
    page: String(page),
    pageSize: String(LOGINS_PAGE_SIZE),
  });
  if (search) query.set("search", search);
  return apiClient<PageDto<LoginUserDto>>(`/users?${query}`);
}

// Under the employees key, so a login change refreshes the employee pages too and back.
export const loginsQueries = {
  list: (filters: LoginListFilters) =>
    queryOptions({
      queryKey: [...EMPLOYEES_QUERY_KEY, "logins", filters],
      queryFn: () => getLoginUsers(filters),
      placeholderData: keepPreviousData,
    }),
};
