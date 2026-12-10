"use client";

import {
  RequestStatusBadge,
  requestQueries,
  type RequestHistoryItem,
} from "@/entities/change-request";
import { ManagerHistoryCard } from "@/entities/manager";
import { formatDateTime } from "@/shared/lib/format-date";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { useCurrentRequest } from "../model/request-context";
import { useTranslations } from "next-intl";
import type { Translator } from "@/shared/i18n";

/** "Tarix" tab (/change-requests/[id]/history): every step of the request, and its managers. */
export function RequestHistory() {
  const t = useTranslations();
  const request = useCurrentRequest();
  // Newest first, like the manager history below it.
  const steps = request.history
    .map((step, index) => ({ step, text: stepText(t, step, request.history[index - 1]), index }))
    .reverse();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("changeRequests.requestHistory.sorovTarixi")}</CardTitle>
          <CardDescription>{t("changeRequests.requestHistory.kimQachonVaNima")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-col">
            {steps.map(({ step, text, index }) => (
              <li
                key={index}
                className="flex flex-col gap-1 border-b py-3 text-sm first:pt-0 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium">{text}</span>
                  <RequestStatusBadge status={step.status} />
                </div>
                {step.reason ? (
                  <p className="break-words whitespace-pre-line">{step.reason}</p>
                ) : null}
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(step.at)}, {step.by?.fullName ?? t("common.ochirilganXodim")}
                </p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
      <ManagerHistoryCard
        queryKey={requestQueries.detail(request.id).queryKey}
        path={`/change-requests/${request.id}`}
      />
    </div>
  );
}

/** What happened, told from the step and the one before it. */
function stepText(t: Translator, step: RequestHistoryItem, before: RequestHistoryItem | undefined): string {
  const name = step.assignee?.fullName;
  if (!before) return name ? t("changeRequests.requestHistory.sorovYozildiIjrochi", { name }) : t("changeRequests.requestHistory.sorovYozildi");
  if (step.status === "CONVERTED") return t("changeRequests.requestHistory.buyurtmagaAylantirildi");
  if (step.status === "REJECTED") return t("changeRequests.requestHistory.radEtildi");
  if (before.status === "REJECTED") return t("changeRequests.requestHistory.qaytaOchildi");
  if (before.status === "DONE") return t("changeRequests.requestHistory.qaytaIshlashgaQaytarildi");
  if ((step.assignee?.id ?? null) !== (before.assignee?.id ?? null)) {
    if (!name) return t("changeRequests.requestHistory.ijrochiOlibTashlandi");
    return before.assignee
      ? t("changeRequests.requestHistory.ijrochiAlmashtirildi", { fullName: before.assignee.fullName, name })
      : t("changeRequests.requestHistory.ijrochiBiriktirildi", { name });
  }
  return step.status === "DONE" ? t("changeRequests.requestHistory.ishBajarildi") : t("changeRequests.requestHistory.ishBoshlandi");
}
