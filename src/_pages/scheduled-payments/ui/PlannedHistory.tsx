"use client";

import { dueText } from "@/entities/scheduled-payment";
import { formatDateTime } from "@/shared/lib/format-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { useCurrentPlanned } from "../model/planned-context";
import { useTranslations } from "next-intl";

/** "Muddat tarixi" tab (/transactions/schedule/[id]/history): every move of the due date. */
export function PlannedHistory() {
  const t = useTranslations();
  const planned = useCurrentPlanned();
  // Newest first.
  const changes = [...planned.dueChanges].reverse();
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>{t("common.muddatTarixi")}</CardTitle>
        <CardDescription>{t("scheduledPayments.plannedHistory.kimQachonVaNima")}</CardDescription>
      </CardHeader>
      <CardContent>
        {changes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("scheduledPayments.plannedHistory.muddatOzgartirilmaganHozirHam", { value: dueText(t, planned.due).toLowerCase() })}
          </p>
        ) : (
          <ol className="flex flex-col">
            {changes.map((change, index) => (
              <li
                key={index}
                className="flex flex-col gap-1 border-b py-3 text-sm first:pt-0 last:border-b-0 last:pb-0"
              >
                <span className="font-medium tabular-nums">
                  {dueText(t, change.from)} → {dueText(t, change.to)}
                </span>
                {change.reason ? (
                  <p className="break-words whitespace-pre-line">{change.reason}</p>
                ) : null}
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(change.at)}, {change.by?.fullName ?? t("common.ochirilganXodim")}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
