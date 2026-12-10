"use client";

import { dueText } from "@/entities/scheduled-payment";
import { formatDateTime } from "@/shared/lib/format-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { useCurrentPlanned } from "../model/planned-context";

/** "Muddat tarixi" tab (/transactions/schedule/[id]/history): every move of the due date. */
export function PlannedHistory() {
  const planned = useCurrentPlanned();
  // Newest first.
  const changes = [...planned.dueChanges].reverse();
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Muddat tarixi</CardTitle>
        <CardDescription>Kim, qachon va nima uchun muddatni oʻzgartirgan.</CardDescription>
      </CardHeader>
      <CardContent>
        {changes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Muddat oʻzgartirilmagan: hozir ham {dueText(planned.due).toLowerCase()}.
          </p>
        ) : (
          <ol className="flex flex-col">
            {changes.map((change, index) => (
              <li
                key={index}
                className="flex flex-col gap-1 border-b py-3 text-sm first:pt-0 last:border-b-0 last:pb-0"
              >
                <span className="font-medium tabular-nums">
                  {dueText(change.from)} → {dueText(change.to)}
                </span>
                {change.reason ? (
                  <p className="break-words whitespace-pre-line">{change.reason}</p>
                ) : null}
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(change.at)}, {change.by?.fullName ?? "oʻchirilgan xodim"}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
