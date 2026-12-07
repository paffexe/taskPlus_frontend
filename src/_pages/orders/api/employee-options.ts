import { queryOptions } from "@tanstack/react-query";
import { EMPLOYEES_QUERY_KEY, apiClient } from "@/shared/api";

/** One of GET /users/employee-options: an active, not archived employee of any role. */
export type EmployeeOption = { id: number; fullName: string };

/** The picked employee; `active: false` for one who left (still shown, can't be picked again). */
export type PickedEmployee = { id: number; fullName: string; active?: boolean };

export const employeeQueries = {
  /** By name. Under the employees key: hiring or archiving refreshes it. */
  options: () =>
    queryOptions({
      queryKey: [...EMPLOYEES_QUERY_KEY, "employee-options"],
      queryFn: () => apiClient<EmployeeOption[]>("/users/employee-options"),
      staleTime: 60_000,
    }),
};
