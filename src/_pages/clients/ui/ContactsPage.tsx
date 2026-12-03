import { Suspense } from "react";
import { ContactsList } from "./ContactsList";
import { ContactsTableSkeleton } from "./ContactsTable";

/**
 * Contacts screen: the people at every client company, found by name, phone, @username or
 * company. No page title: the sidebar already names the page.
 */
export function ContactsPage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<ContactsTableSkeleton />}>
      <ContactsList />
    </Suspense>
  );
}
