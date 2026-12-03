import { Suspense } from "react";
import { ClientCard, ClientCardSkeleton } from "./ClientCard";

/** Client card screen: /clients/[id] (handoff §7). */
export function ClientCardPage() {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<ClientCardSkeleton />}>
      <ClientCard />
    </Suspense>
  );
}
