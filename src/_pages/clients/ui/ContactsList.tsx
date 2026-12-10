"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, PlusIcon, ShieldX } from "lucide-react";
import { ApiError, useSession } from "@/shared/api";
import { hasPermission } from "@/shared/auth";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/shared/ui/empty";
import { ListPagination } from "@/shared/ui/list-pagination";
import { CONTACTS_PAGE_SIZE, clientsQueries, type ContactListItem } from "../api/clients";
import type { TableSorting } from "@/shared/ui/sortable-table-head";
import {
  DEFAULT_CONTACT_SORT,
  defaultContactFilters,
  parseContactFilters,
  serializeContactFilters,
  type ContactFilters,
  type ContactSortField,
} from "../model/contact-filters";
import { ContactDialog } from "./ContactDialog";
import { ContactsTable, ContactsTableSkeleton } from "./ContactsTable";
import { ContactsToolbar } from "./ContactsToolbar";
import { useTranslations } from "next-intl";

/** Every client company's contact people, with search, filters and pages (handoff §7). */
export function ContactsList() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useSession();
  const permissions = user?.permissions ?? [];
  const canEdit = hasPermission(permissions, "clients.update");
  const canDelete = hasPermission(permissions, "clients.hard_delete");

  const queryString = searchParams.toString();
  const filters = useMemo(
    () => parseContactFilters(new URLSearchParams(queryString)),
    [queryString],
  );

  /** Changes filters in the URL; any change other than the page goes back to page 1. */
  const updateFilters = useCallback(
    (patch: Partial<ContactFilters>) => {
      const query = serializeContactFilters({ ...filters, page: 1, ...patch });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );
  // "Tozalash" clears search and filters; the table keeps its order.
  const resetFilters = useCallback(
    () => updateFilters({ ...defaultContactFilters, sort: filters.sort }),
    [updateFilters, filters.sort],
  );
  const sorting = useMemo<TableSorting<ContactSortField>>(
    () => ({
      sort: filters.sort,
      fallback: DEFAULT_CONTACT_SORT,
      onChange: (sort) => updateFilters({ sort }),
    }),
    [filters.sort, updateFilters],
  );

  const query = useQuery(clientsQueries.contacts(filters));
  const data = query.data;

  // The company in `?client=`: its name comes with its contacts, or from its card.
  const companyFromRows = data?.items.find((item) => item.client.id === filters.clientId)?.client;
  const companyCard = useQuery({
    ...clientsQueries.detail(filters.clientId ?? 0),
    enabled: !!filters.clientId && !companyFromRows,
  });
  const company = companyFromRows ?? companyCard.data ?? null;

  // A page past the end (old link, or the last row on it was archived) → the last page.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / CONTACTS_PAGE_SIZE)) : null;
  useEffect(() => {
    if (lastPage && filters.page > lastPage && !query.isPlaceholderData) {
      updateFilters({ page: lastPage });
    }
  }, [lastPage, filters.page, query.isPlaceholderData, updateFilters]);

  const [dialog, setDialog] = useState<{ open: boolean; contact: ContactListItem | null }>({
    open: false,
    contact: null,
  });
  // Adding while one company is shown starts with that company (unless it is archived).
  const addTo = company && !company.archivedAt ? { id: company.id, name: company.name } : null;

  const addButton = canEdit ? (
    <Button size="sm" onClick={() => setDialog({ open: true, contact: null })}>
      <PlusIcon data-icon="inline-start" />
      {t("common.kontaktQoshish")}
    </Button>
  ) : null;

  const toolbar = (
    <ContactsToolbar
      filters={filters}
      companyName={company?.name ?? null}
      onChange={updateFilters}
      onReset={resetFilters}
      actions={addButton}
    />
  );

  const dialogNode = canEdit ? (
    <ContactDialog
      client={
        dialog.contact
          ? { id: dialog.contact.client.id, name: dialog.contact.client.name }
          : addTo
      }
      pickClient
      contact={dialog.contact}
      open={dialog.open}
      onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
    />
  ) : null;

  if (query.isError && !data) {
    const forbidden = query.error instanceof ApiError && query.error.status === 403;
    if (forbidden) {
      return (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShieldX />
            </EmptyMedia>
            <EmptyTitle>{t("common.ruxsatYoq")}</EmptyTitle>
            <EmptyDescription>{t("clients.contactsList.kontaktlarRoyxatiniKorishUchun")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }
    return (
      <div className="flex flex-col gap-4">
        {toolbar}
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("clients.contactsList.kontaktlarniYuklabBolmadi")}</AlertTitle>
          <AlertDescription>
            {query.error instanceof ApiError
              ? t("shared.errors.server")
              : t("shared.errors.network")}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              variant="outline"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
            >
              {t("common.qaytaUrinish")}
            </Button>
          </AlertAction>
        </Alert>
        {dialogNode}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {toolbar}
      {data ? (
        <>
          <ContactsTable
            contacts={data.items}
            canEdit={canEdit}
            canDelete={canDelete}
            filters={filters}
            sorting={sorting}
            isUpdating={query.isPlaceholderData}
            onEdit={(contact) => setDialog({ open: true, contact })}
            onResetFilters={resetFilters}
            createAction={addButton}
          />
          <ListPagination
            page={filters.page}
            pageSize={CONTACTS_PAGE_SIZE}
            total={data.total}
            isUpdating={query.isPlaceholderData}
            onPageChange={(page) => {
              updateFilters({ page });
              // The buttons sit under the table: start the new page from its top.
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </>
      ) : (
        <ContactsTableSkeleton withToolbar={false} />
      )}
      {dialogNode}
    </div>
  );
}
