import Link from "next/link";
import { changeRequestRoute } from "@/shared/config";
import { formatDateOnly } from "@/shared/lib/format-date";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { RequestListItem } from "../api/change-requests";
import { RequestAssignee } from "./RequestAssignee";
import { RequestDeadline } from "./RequestDeadline";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { useTranslations } from "next-intl";

/** A short list of requests where their project is already known (a project's tab). */
export function RequestsCompactTable({ requests }: { requests: readonly RequestListItem[] }) {
  const t = useTranslations();
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="hidden w-0 sm:table-cell">{t("common.id")}</TableHead>
            <TableHead>{t("common.sorov")}</TableHead>
            <TableHead>{t("common.holat")}</TableHead>
            <TableHead className="hidden md:table-cell">{t("common.ijrochi")}</TableHead>
            <TableHead className="hidden lg:table-cell">{t("common.kelgan")}</TableHead>
            <TableHead className="hidden sm:table-cell">{t("common.muddat")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id} className="relative cursor-pointer">
              <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                {request.id}
              </TableCell>
              <TableCell className="whitespace-normal">
                <div className="flex min-w-0 flex-col">
                  <Link
                    href={changeRequestRoute(request.id)}
                    className="font-medium break-words outline-none after:absolute after:inset-0 focus-visible:underline"
                  >
                    {request.title}
                  </Link>
                  {request.moduleName ? (
                    <span className="text-xs text-muted-foreground">{request.moduleName}</span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>
                <RequestStatusBadge status={request.status} />
              </TableCell>
              <TableCell className="hidden whitespace-normal md:table-cell">
                <RequestAssignee assignee={request.assignee} />
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                {formatDateOnly(request.receivedOn)}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <RequestDeadline request={request} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
