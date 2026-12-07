"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { EmployeeBalance, EmployeeNotFound } from "./EmployeeBalance";
import { RowsSkeleton } from "./states";

/** One employee's balance: /transactions/balances/[id]. */
export function EmployeeBalancePage() {
  // The id comes from the URL (useParams), which is request-time data: needs a boundary.
  return (
    <Suspense fallback={<RowsSkeleton />}>
      <FromUrl />
    </Suspense>
  );
}

function FromUrl() {
  const { id } = useParams<{ id: string }>();
  // Fresh filters for each employee.
  return /^[1-9]\d{0,9}$/.test(id) ? (
    <EmployeeBalance key={id} userId={Number(id)} />
  ) : (
    <EmployeeNotFound />
  );
}
