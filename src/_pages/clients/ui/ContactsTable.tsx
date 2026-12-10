import Link from "next/link";
import { Archive, CornerDownRight, SearchX, UsersRound } from "lucide-react";
import { clientRoute } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/empty";
import { Skeleton } from "@/shared/ui/skeleton";
import { SortableTableHead, type TableSorting } from "@/shared/ui/sortable-table-head";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { ContactListItem } from "../api/clients";
import {
  hasActiveContactFilters,
  type ContactFilters,
  type ContactSortField,
} from "../model/contact-filters";
import { ContactPerson, ContactRowActions, PhoneCell } from "./ContactRow";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** Screen-reader name of the last (buttons) column. */
const ACTIONS_COLUMN = (t: Translator) => t("clients.contactsTable.amallar");

type ContactsTableProps = {
  contacts: ContactListItem[];
  /** `clients.update`: edit, archive, restore. */
  canEdit: boolean;
  /** `clients.hard_delete`. */
  canDelete: boolean;
  filters: ContactFilters;
  sorting: TableSorting<ContactSortField>;
  /** True while the next page or filter result is loading (the old rows stay visible). */
  isUpdating: boolean;
  onEdit: (contact: ContactListItem) => void;
  onResetFilters: () => void;
  /** Empty list without filters: the first contact is added from here. */
  createAction?: React.ReactNode;
};

export function ContactsTable({
  contacts,
  canEdit,
  canDelete,
  filters,
  sorting,
  isUpdating,
  onEdit,
  onResetFilters,
  createAction,
}: ContactsTableProps) {
  const t = useTranslations();
  if (contacts.length === 0) {
    return (
      <ContactsEmpty filters={filters} onResetFilters={onResetFilters} createAction={createAction} />
    );
  }

  return (
    <div
      className={cn("rounded-lg border transition-opacity", isUpdating && "opacity-60")}
      aria-busy={isUpdating}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <SortableTableHead field="id" sorting={sorting} className="w-0">
              {t("common.id")}
            </SortableTableHead>
            <SortableTableHead field="fullName" sorting={sorting}>
              {t("clients.contactsTable.kontakt")}
            </SortableTableHead>
            <TableHead>{t("common.telefon")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("common.kompaniya")}</TableHead>
            <SortableTableHead field="createdAt" sorting={sorting} className="hidden lg:table-cell">
              {t("common.qoshilgan")}
            </SortableTableHead>
            {canEdit ? (
              <TableHead>
                <span className="sr-only">{ACTIONS_COLUMN(t)}</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.map((contact) => (
            <TableRow key={contact.id} className="group">
              <TableCell className="text-muted-foreground tabular-nums">{contact.id}</TableCell>
              <TableCell className="whitespace-normal">
                <ContactPerson
                  contact={contact}
                  badge={
                    contact.archivedAt ? (
                      <Badge variant="secondary">
                        <Archive data-icon="inline-start" />
                        {t("common.arxivda")}
                      </Badge>
                    ) : null
                  }
                >
                  {/* Phones and tablets have no company column: say it under the name. */}
                  <span className="truncate text-xs text-muted-foreground md:hidden">
                    {contact.client.name}
                  </span>
                </ContactPerson>
              </TableCell>
              <TableCell>
                <PhoneCell phone={contact.phone} />
              </TableCell>
              <TableCell className="hidden whitespace-normal md:table-cell">
                <CompanyCell company={contact.client} />
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                {formatDate(contact.createdAt)}
              </TableCell>
              {canEdit ? (
                <TableCell className="w-0">
                  <ContactRowActions
                    contact={contact}
                    canDelete={canDelete}
                    // Archiving a company archives its contacts; they come back with it.
                    restoreLockedReason={
                      contact.client.archivedAt ? t("clients.contactsTable.avvalKompaniyaniArxivdanTiklang") : null
                    }
                    onEdit={() => onEdit(contact)}
                  />
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** The contact's company (a link to its card), and the head company of a branch. */
function CompanyCell({ company }: { company: ContactListItem["client"] }) {
  const t = useTranslations();
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={clientRoute(company.id)}
          className="underline decoration-border underline-offset-4 hover:decoration-current"
        >
          {company.name}
        </Link>
        {company.archivedAt ? (
          <Badge variant="outline" className="text-muted-foreground">
            {t("common.arxivda")}
          </Badge>
        ) : null}
      </div>
      {company.parent ? (
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <CornerDownRight className="size-3 shrink-0" />
          <Link
            href={clientRoute(company.parent.id)}
            className="truncate underline-offset-4 hover:text-foreground hover:underline"
          >
            {company.parent.name}
          </Link>
        </span>
      ) : null}
    </div>
  );
}

function ContactsEmpty({
  filters,
  onResetFilters,
  createAction,
}: Pick<ContactsTableProps, "filters" | "onResetFilters" | "createAction">) {
  const t = useTranslations();
  const filtered = hasActiveContactFilters(filters);
  const archiveOnly = filters.archived === "true" && !filters.search;

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          {archiveOnly ? <Archive /> : filtered ? <SearchX /> : <UsersRound />}
        </EmptyMedia>
        <EmptyTitle>
          {archiveOnly ? t("common.arxivBosh") : filtered ? t("common.hechNarsaTopilmadi") : t("clients.contactsEmpty.haliKontaktlarYoq")}
        </EmptyTitle>
        <EmptyDescription>
          {archiveOnly
            ? t("clients.contactsEmpty.arxivlanganKontaktlarShuYerda")
            : filtered
              ? t("clients.contactsEmpty.boshqaIsmTelefonUsername")
              : t("clients.contactsEmpty.mijozKompaniyalardagiKishilarShu")}
        </EmptyDescription>
      </EmptyHeader>
      {filtered ? (
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={onResetFilters}>
            {t("common.filtrlarniTozalash")}
          </Button>
        </EmptyContent>
      ) : createAction ? (
        <EmptyContent>{createAction}</EmptyContent>
      ) : null}
    </Empty>
  );
}

/** Placeholder rows while the first page loads. */
export function ContactsTableSkeleton({ withToolbar = true }: { withToolbar?: boolean }) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-4" aria-busy>
      {withToolbar ? (
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-full sm:w-80" />
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-48" />
        </div>
      ) : null}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-0">{t("common.id")}</TableHead>
              <TableHead>{t("clients.contactsTableSkeleton.kontakt")}</TableHead>
              <TableHead>{t("common.telefon")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("common.kompaniya")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("common.qoshilgan")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }, (_, row) => (
              <TableRow key={row}>
                <TableCell>
                  <Skeleton className="h-3.5 w-6" />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-full" />
                    <Skeleton className="h-3.5 w-36" />
                  </div>
                </TableCell>
                <TableCell>
                  <Skeleton className="h-3.5 w-28" />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Skeleton className="h-3.5 w-32" />
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <Skeleton className="h-3.5 w-20" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
