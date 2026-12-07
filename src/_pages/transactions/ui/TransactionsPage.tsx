import { Suspense } from "react";
import { TransactionsList } from "./TransactionsList";
import { TransactionsSkeleton } from "./TransactionsTable";

/** Tranzaksiyalar → Barchasi. No page title: the sidebar already names the page. */
export function TransactionsPage() {
  return (
    // The list reads its filters from the URL (useSearchParams), which needs a boundary.
    <Suspense fallback={<TransactionsSkeleton />}>
      <TransactionsList />
    </Suspense>
  );
}

/** Tranzaksiyalar → Tasdiqlash: the drafts. */
export function ApprovalPage() {
  return (
    <Suspense fallback={<TransactionsSkeleton />}>
      <TransactionsList draftsOnly />
    </Suspense>
  );
}
