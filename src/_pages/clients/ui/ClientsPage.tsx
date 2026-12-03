import { Suspense } from "react";
import { ClientsList } from "./ClientsList";
import { ClientsTableSkeleton } from "./ClientsTable";
import { CreateClientButton } from "./CreateClientButton";

/**
 * Clients screen (handoff §7): companies and their branches, with search, filters and pages.
 * No page title: the sidebar already names the page.
 */
export function ClientsPage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<ClientsTableSkeleton />}>
      <ClientsList actions={<CreateClientButton />} />
    </Suspense>
  );
}
