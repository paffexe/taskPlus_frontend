import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { SERVICES_QUERY_KEY, apiClient } from "@/shared/api";
import type { Currency } from "@/shared/lib/money";

/** Handoff §9. */
export type ServiceCategoryRef = { id: number; name: string; archivedAt: string | null };

/** One row of GET /services. */
export type ServiceListItem = {
  id: number;
  name: string;
  category: ServiceCategoryRef;
  /** Whole units of `currency` ("5000000"); `null` together with `currency`: agreed per order. */
  defaultPrice: string | null;
  currency: Currency | null;
  createdAt: string;
  archivedAt: string | null;
};

/** GET /services/:id, and the answer of create, edit and restore. */
export type ServiceCard = ServiceListItem & { description: string | null; updatedAt: string };

/** One of the company's service categories (GET /services/categories). */
export type ServiceCategory = {
  id: number;
  name: string;
  /** Active services in it. */
  servicesCount: number;
  archivedAt: string | null;
};

export type ArchivedFilter = "false" | "true" | "all";

export type ServiceSortField = "id" | "name" | "createdAt";

/** `?…` of GET /services. */
export type ServiceListParams = {
  search?: string;
  categoryId?: number | null;
  archived: ArchivedFilter;
  sort: ServiceSortField;
  order: "asc" | "desc";
  page: number;
  pageSize: number;
};

export type ServicePage = {
  items: ServiceListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** GET /services — filtered, sorted and paged on the backend. */
export function getServices(params: ServiceListParams) {
  const query = new URLSearchParams({
    archived: params.archived,
    sort: params.sort,
    order: params.order,
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.search) query.set("search", params.search);
  if (params.categoryId) query.set("categoryId", String(params.categoryId));
  return apiClient<ServicePage>(`/services?${query}`);
}

export const serviceQueries = {
  all: () => SERVICES_QUERY_KEY,
  list: (params: ServiceListParams) =>
    queryOptions({
      queryKey: [...SERVICES_QUERY_KEY, "list", params],
      queryFn: () => getServices(params),
      // Keep the current page on screen while the next one (or a new filter) loads.
      placeholderData: keepPreviousData,
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: [...SERVICES_QUERY_KEY, "detail", id],
      queryFn: () => apiClient<ServiceCard>(`/services/${id}`),
    }),
  /** By name; not paged (a short list). */
  categories: (archived: ArchivedFilter = "false") =>
    queryOptions({
      queryKey: [...SERVICES_QUERY_KEY, "categories", archived],
      queryFn: () =>
        apiClient<ServiceCategory[]>(`/services/categories?${new URLSearchParams({ archived })}`),
      staleTime: 60_000,
    }),
};
