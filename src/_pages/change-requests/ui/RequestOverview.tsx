"use client";

import { useState, type ReactNode } from "react";
import { ClipboardListIcon, UserRoundPlusIcon } from "lucide-react";
import { RequestAssignee } from "@/entities/change-request";
import { useSession } from "@/shared/api";
import { cn } from "@/shared/lib/cn";
import { formatDate, formatDateOnly } from "@/shared/lib/format-date";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { requestAccess } from "../model/request-access";
import { useCurrentRequest } from "../model/request-context";
import { RequestAssigneeDialog } from "./RequestAssigneeDialog";
import { RequestConvertDialog } from "./RequestConvertDialog";

/** "Umumiy" tab (/change-requests/[id]): what was asked, who does it, and every date. */
export function RequestOverview() {
  const request = useCurrentRequest();
  const { user } = useSession();
  const access = requestAccess(request, user?.permissions ?? [], user?.id);
  const [assigning, setAssigning] = useState(false);
  const [converting, setConverting] = useState(false);
  const late = request.daysLate !== null && request.daysLate > 0;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Mijoz nima soʻradi</CardTitle>
          </CardHeader>
          <CardContent>
            {request.description ? (
              <p className="text-sm break-words whitespace-pre-line">{request.description}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Batafsil yozilmagan.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ijrochi</CardTitle>
            <CardDescription>
              {request.assignee ? (
                <RequestAssignee
                  assignee={request.assignee}
                  className="font-medium text-foreground"
                />
              ) : (
                "Soʻrov hali hech kimga biriktirilmagan."
              )}
            </CardDescription>
            {access.canAssign ? (
              <CardAction>
                <Button variant="outline" size="sm" onClick={() => setAssigning(true)}>
                  <UserRoundPlusIcon data-icon="inline-start" />
                  {request.assignee ? "Almashtirish" : "Biriktirish"}
                </Button>
              </CardAction>
            ) : null}
          </CardHeader>
        </Card>

        {access.canConvert ? (
          <Card>
            <CardHeader>
              <CardTitle>Pullik ishmi?</CardTitle>
              <CardDescription>
                Mijoz pul toʻlashga rozi boʻlsa, soʻrovni buyurtmaga aylantiring: summa, toʻlovlar va
                jamoa buyurtmada yuritiladi.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" onClick={() => setConverting(true)}>
                <ClipboardListIcon data-icon="inline-start" />
                Buyurtmaga aylantirish
              </Button>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <Card className="lg:sticky lg:top-6">
        <CardHeader>
          <CardTitle>Maʼlumotlar</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col gap-3 text-sm">
            <DetailRow label="Modul">{request.moduleName ?? <Dash />}</DetailRow>
            <DetailRow label="Kim soʻradi">{request.requestedBy ?? <Dash />}</DetailRow>
            <Separator />
            <DetailRow label="Kelgan">{formatDateOnly(request.receivedOn)}</DetailRow>
            <DetailRow label="Muddat">
              {request.deadline ? formatDateOnly(request.deadline) : <Dash />}
            </DetailRow>
            <DetailRow label="Bajarilgan">
              {request.doneOn ? formatDateOnly(request.doneOn) : <Dash />}
            </DetailRow>
            {request.daysLate !== null ? (
              <DetailRow label="Kechikish">
                <span className={cn(late ? "text-destructive" : "text-success")}>
                  {late ? `${request.daysLate} kun` : "Oʻz vaqtida"}
                </span>
              </DetailRow>
            ) : null}
            <Separator />
            <DetailRow label="Qoʻshilgan">{formatDate(request.createdAt)}</DetailRow>
            <DetailRow label="Oʻzgartirilgan">{formatDate(request.updatedAt)}</DetailRow>
            {request.archivedAt ? (
              <DetailRow label="Arxivlangan">{formatDate(request.archivedAt)}</DetailRow>
            ) : null}
          </dl>
        </CardContent>
      </Card>

      {access.canAssign ? (
        <RequestAssigneeDialog request={request} open={assigning} onOpenChange={setAssigning} />
      ) : null}
      {access.canConvert ? (
        <RequestConvertDialog request={request} open={converting} onOpenChange={setConverting} />
      ) : null}
    </div>
  );
}

function Dash() {
  return <span className="font-normal text-muted-foreground">—</span>;
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words tabular-nums">{children}</dd>
    </div>
  );
}
